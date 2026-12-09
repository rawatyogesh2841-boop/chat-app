import axios, { create } from "axios";
import TryCatch from "../config/TryCatch.js"
import type { AuthRequest } from "../middlewares/isAuth.js"
import { Chat } from "../models/chat.js";
import { Messages } from "../models/messages.js";
import { getReciverSockrtId, io } from "../config/socket.js";


export const CreatNewChat = TryCatch(async(req: AuthRequest, res)=>{
    const userID = req.user?._id;
    const {otherUserId} = req.body

    if (!otherUserId){
        res.status(400).json({
            message:"Other userid require",
        });
        return;
    }

    const existChat = await Chat.findOne({
        user:{$all: [userID, otherUserId], $size:2},
    });

    if (existChat){
        res.json({
            message: "Caht already  exist",
            chatId: existChat._id,
        });
        return;
    }
    const newChat =await Chat.create({
        user: [userID, otherUserId],
    });

    res.status(201).json({
        message: "New chat created",
        chatId: newChat._id
    })
});


export const getAllChat = TryCatch(async(req:AuthRequest, res)=>{
    const userId = req.user?._id;
    if (!userId){
        res.status(400).json({
            message:"UserId messing"
        })
        return;
    }


    const chats = await Chat.find({user: userId}).sort({ updateAt: -1});

    const chatwithUserData= await Promise.all(
        chats.map(async(chat)=>{
            const otherUserId = chat.user.find((id) => id !== userId);


            const unSeenCount = await Messages.countDocuments({
                chatId: chat._id,
                sender: { $ne: userId},
                seen: false,
            });

            try{
                const {data} = await axios.get(`${process.env.USER_SERVICE}/api/v1/user/${otherUserId}`)

                return{
                    user: data,
                    chat:{
                        ...chat.toObject(),
                        letestMsg: chat.letestMsg || null,

                        unseenCount: unSeenCount,
                    },
                }
            }catch(error){
                console.log(error);
                return{
                    user:{_id:otherUserId, name: "UnKnown User"},
                     chat:{
                        ...chat.toObject(),
                        letestMsg: chat.letestMsg || null,

                        unseenCount: unSeenCount,
                     },
                }
                
            }


        })
    );

    res.json({
        chats: chatwithUserData
    })
});


export const  sendMsg = TryCatch(async(req: AuthRequest, res)=>{
    const senderId = req.user?._id;
    const { chatId, text } = req.body;
    const imgFile = req.file;

    if (!senderId){
        res.status(401).json({
            message: "unAuthorized"
    });
    return;
    }
    if (!chatId){
        res.status(400).json({
            messages: "chat id require"
        });
        return;
    }
    if (!text && !imgFile){
        res.status(400).json({
            message: "Either text or image require"
        });
        return;
    }

    const chat = await Chat.findById(chatId)

    if (!chat){
        res.status(404).json({
            message: "Chat not found"
        });
        return;
    }

    const isUserinChat = chat.user.some(
        (userId)=> userId.toString() ===senderId.toString()
    );

    if (!isUserinChat){
        res.status(403).json({
            message: "you are not a part of the chat"
        });
        return;
    }

    const otherUserId = chat.user.find(
        (userId) => userId.toString() !== senderId.toString()
    );

    
    if (!otherUserId){
        res.status(401).json({
            message: "NO auther user"
    });
    return;
    }
// socket setup
const receiverSocketId = getReciverSockrtId(otherUserId.toString())
let isReceiverInChatRoom = false

if(receiverSocketId){
    const receiverSocket = io.sockets.sockets.get(receiverSocketId)
    if(receiverSocket && receiverSocket.rooms.has(chatId)){
        isReceiverInChatRoom = true;
    }
}

let messageData : any ={
    chatId: chatId,
    sender: senderId,
    seen: isReceiverInChatRoom,
    seenAt: isReceiverInChatRoom ? new Date() : undefined,
};

if (imgFile){
    messageData.image ={
        url: imgFile.path,
        publicId: imgFile.filename
    };
    messageData.msgType = "image";
    messageData.text  = text ||"";
}else{
    messageData.text = text;

    messageData.msgType = "text";
}

const message = new Messages(messageData);

const saveMessage = await message.save();

const latestMessageText = imgFile? "📷 Image": text

await Chat.findByIdAndUpdate(chatId,{
    letestMsg:{
        text:latestMessageText,
        sender: senderId,
    },
    updateAt : new Date(),
    
},
{new: true}
);

//emit to socket
io.to(chatId).emit("newMessage",saveMessage)

if (receiverSocketId){
    io.to(receiverSocketId).emit("newMessage",saveMessage);
}

const senderSocketId = getReciverSockrtId(senderId.toString())
if(senderSocketId){
    io.to(senderSocketId).emit("newMessage",saveMessage)
}

if(isReceiverInChatRoom && senderSocketId){
    io.to(senderSocketId).emit("messageSeen",{
        chatId: chatId,
        seenBy : otherUserId,
        msgIds: [saveMessage._id]
    })
}


res.status(201).json({
    message: saveMessage,
    sender : senderId,
})

})

export const getMsgByChat = TryCatch(async(
    req: AuthRequest, res)=>{
        const userId = req.user?._id
        const {chatId} = req.params;

        if (!userId){
        res.status(401).json({
            messages: "UnAuthrorized",
        });
        return;
    }
    if (!chatId){
        res.status(400).json({
            messages: "chat id require"
        });
        return;
    }

    const chat = await Chat.findById(chatId);

     if (!chat){
        res.status(404).json({
            messages: "chat not found"
        });
        return;
    }

     const isUserinChat = chat.user.some(
        (chatUserId)=> chatUserId.toString() === userId.toString()
    );

    if (!isUserinChat){
        res.status(403).json({
            message: "you are not a part of the chat"
        });
        return;
    }

    const messageTOMarkSeen = await Messages.find({
        chatId: chatId,
        sender: {$ne: userId},
        seen: false,
    });
    await Messages.updateMany({
        chatId: chatId,
        sender: {$ne: userId},
        seen: false,
    },{
        seen : true,
        seenAt: new Date(),
    });

    const messages = await Messages.find({ chatId }).sort({
        createdAt : 1 });


        const otherUserId = chat.user.find((id)=> id !== userId);

        try{
             const {data} = await axios.get(`${process.env.USER_SERVICE}/api/v1/user/${otherUserId}`);

             if(!otherUserId){
                 res.status(400).json({
            message: "No user and No other user"
        });
        return;
             }

             //socket work
             if(messageTOMarkSeen.length>0){
                const otherUserSocketId = getReciverSockrtId(otherUserId.toString())
                if(otherUserSocketId){
                    io.to(otherUserSocketId).emit("messageSeen",{
                        chatId: chatId,
                        seenBy : userId,
                        messageIds : messageTOMarkSeen.map((msg) => msg._id)
                    })
                }
             }


             res.json({
                messages,
                user: data,
             })

        }catch(error){
            console.log(error);
            res.json({
                messages,
                user: { _id: otherUserId, name:"unknowen"}
            })
            
        }
    }
)