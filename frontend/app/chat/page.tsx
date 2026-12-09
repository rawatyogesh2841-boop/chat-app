"use client"
import Loading from '@/src/components/Loading';
import { chat_service, useAppData, User } from '@/src/contest/Appcontex';
import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import ChatSidebar from '@/src/components/chatSidebar';
import toast from 'react-hot-toast';
import Cookies from 'js-cookie';
import axios from 'axios';
import ChatHeadr from '@/src/components/chatHeader';
import ChatMessages from '@/src/components/ChatMessages';
import MessageInput from '@/src/components/messageInput';
import { SocketData } from '@/src/contest/SocketContext';



export interface Message {
  _id: string;
  chatId: string;
  sender?: string;
  senderId?: string;
  text: string;
  image?: {
    url:string;
    public_id:string;
  };
  messageType: "text" | "image";
  seen: boolean;
  seenAt: String;
  createdAt: String;
}

export const Chat = () => {
  const { loading,
     isAuth,
      logoutUser,
       chats,
       user: loggedInUser ,
       users,
       fetchChats,
       setChats 
      } = useAppData();

      const {onlineUsers, socket} = SocketData()


  const [selectUser, setSelectUser] = useState<string | null>(null);
  const [message, setMessage] = useState("")
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [messages, setMessages] = useState<Message[] | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [showAllUaer, setShowAllUser] = useState(false)
  const [isTyping, setIsTyping] = useState(false)
  const [typingTimeout, setTypingTimeout] = useState<NodeJS.Timeout | null>(null)


  const router = useRouter()

  useEffect(() => {
    if (!loading && !isAuth) {
      router.push("/login")
    }
  }, [isAuth, loading, router])


   const handlelogout =()=> logoutUser();

   async function fetchChat() {
    const token = Cookies.get("token")
    try{
      const {data} = await axios.get(`${chat_service}/api/v1/message/${selectUser}`,
        {
        headers:{
          Authorization :`Bearer ${token}`,}
        })

        setMessages(data.messages)
        setUser(data.user)
        await fetchChats()
    }catch(error){
      console.log(error)
      toast.error("Failed to fetch chat")
    }
   }

   const moveChatTop = (chatId: string, newMessage: any, updateUnSeenCount=true)=>{
    setChats((prev)=>{
      if (!prev) return null;

      const updateChats = [...prev]
      const chatIndex = updateChats.findIndex(
       (chat) => chat.chat._id === chatId
      );

      if(chatIndex !== -1){
        const [moveChat] = updateChats.splice(chatIndex, 1)

        const updateChat = {
          ...moveChat,
          chat:{
            ...moveChat.chat,
            letestMsg:{
              text: newMessage.text,
              sender: newMessage.sender,
            },
            updateAt: new Date().toString(),

            unseenCount : updateUnSeenCount && newMessage.sender !== loggedInUser?._id ?
            (moveChat.chat.unseenCount || 0)+1 :moveChat.chat.unseenCount || 0,
          },
        };
        updateChats.unshift(updateChat)
      }
      return updateChats;
    });
   };

   const resetUnseenCount = (chatId: string)=>{
    setChats((prev)=>{
      if(!prev) return null;
      return prev.map((chat)=>{
        if (chat.chat._id === chatId){
          return{
            ...chat,
            chat:{
              ...chat.chat,
              unseenCount: 0
            }
          }
        }
        return chat;
      })
    })
   }

   async function createChat(u: User) {
    try{
      const token = Cookies.get("token")
      const {data} = await axios.post(`${chat_service}/api/v1/chat/new`,
        {userId: loggedInUser?._id,
         otherUserId:u._id,
      },
    {
      headers:{
        Authorization :`Bearer ${token}`,
      }
    })

    setSelectUser(data.chatId);
    setShowAllUser(false);
    await fetchChats();
    }catch(error){
      toast.error("Failed to start Chat")
    }
   }

   const handleMsgSend = async (e:any, imageFile?: File | null) => {
    e.preventDefault();

    if(!message.trim() && !imageFile ) return;

    if(!selectUser) return;
    // Socket setup

    if (typingTimeout){
      clearTimeout(typingTimeout)
      setTypingTimeout(null)
    }

    socket?.emit("stopTyping",{
      chatId: selectUser,
      userId: loggedInUser?._id
    })

    const token = Cookies.get("token")

    try{
      const formData = new FormData();

      formData.append("chatId", selectUser);

      if (message.trim()) {
        formData.append("text", message);
      }

      if (imageFile) {
        formData.append("image", imageFile);
      }

      const {data} = await axios.post(`${chat_service}/api/v1/message/`,formData,{
        headers:{
          Authorization :`Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        }
      })

      setMessages((prev) =>{
        const currentMessages = prev || [];
        const messageExists = currentMessages.some(
          (msg) => msg._id === data.message._id);

          if (!messageExists) {
            return [...currentMessages, data.message];
          }
          return currentMessages;
      })

      setMessage("");

      const displayText = imageFile? "📷image" : message;


      moveChatTop(
        selectUser!,{
          text: displayText,
          sender: data.sender
        },
        false
      )
    }
    catch(error: any){
      toast.error(error.response.data.message || "Failed to send message")
    }
   }

   const handleTyping  = (value: string) => {
    setMessage(value)

    if(!selectUser || !socket) return;

    // Socket setup
    if(value.trim()){
      socket.emit("typing",{
        chatId : selectUser,
        userId : loggedInUser?._id
      })
    }
    if(typingTimeout){
      clearTimeout(typingTimeout)
    }

    const timeout = setTimeout(()=>{
      socket.emit("stopTyping",{
        chatId : selectUser,
        userId : loggedInUser?._id
      })
    },2000)
    setTypingTimeout(timeout);
   };

   useEffect(()=>{
    socket?.on("newMessage",(message)=>{
      console.log("Receive new message",message);

      if (selectUser === message.chatId){
        setMessages((prev)=>{
          const currentMsg = prev || [];
          const msgExiste = currentMsg.some(
            (msg)=> msg._id === message._id
          )
          if (!msgExiste){
            return [...currentMsg, message];

          }
          return currentMsg
        });

        moveChatTop(message.chatId, message, false);
      }else{
        moveChatTop(message.chatId, message, true)
      }
   });

   socket?.on("messageSeen",(data)=>{
    console.log(" Message seen by:", data);
                                // sender not a senderId    
    if(selectUser === data.chatId){
      setMessages((prev)=>{
        if(!prev) return null;
        return prev.map((msg)=>{
          const senderId = msg.senderId || msg.sender;
          const seenMessageIds = data.messageIds || data.msgIds;
    if(senderId === loggedInUser?._id && seenMessageIds && seenMessageIds.includes(msg._id)){      
            return {
              ...msg,
              seen: true,
              seenAt:new Date().toString()
            }
          }
          else if(senderId === loggedInUser?._id && !seenMessageIds){
            return{
              ...msg,
              seen: true,
              seenAt:new Date().toString()
            }
          }
          return msg
    })
   
      })
    }
   })



    socket?.on("userTyping",(data)=>{
      console.log("recived user typing",data);
      if(data.chatId===selectUser &&data.userId !==loggedInUser?._id){
        setIsTyping(true);
      }
    });

      socket?.on("userStoppedTyping",(data)=>{
      console.log("recived user stop typing",data);
      if(data.chatId===selectUser &&data.userId !==loggedInUser?._id){
        setIsTyping(false)
      }
    });
    return ()=>{
      socket?.off("newMessage")
      socket?.off("messageSeen")
      socket?.off("userTyping")
      socket?.off("userStoppedTyping")
    }
   },[socket, selectUser,setChats, loggedInUser?._id])

  
   useEffect(() => {
    if (selectUser) {
      fetchChat();
      setIsTyping(false);

      resetUnseenCount(selectUser);

      socket?.emit("joinChat", selectUser);

      return()=>{
        socket?.emit("leaveChat",selectUser);
        setMessages(null);
      }
    }
   },[selectUser, socket]);

   useEffect(()=>{
    return()=>{
      if(typingTimeout){
        clearTimeout(typingTimeout)
      }
    }
   },[typingTimeout]);



  if (loading) {
    return <Loading />
  }
  return (
    <div 
    className='flex min-h-screen bg-gray-900 text-white relative
    overflow-hidden'>
    <ChatSidebar sidebarOpen={sidebarOpen} 
    setSidebarOpen={setSidebarOpen}
    showAllUser={showAllUaer}
    setShowAllUser={setShowAllUser}
    users={users}
    loggedInUser={loggedInUser}
    chats={chats}
    selectUser={selectUser}
    setSelectUser={setSelectUser} 
    handlelogout={handlelogout}
    createChat ={createChat} 
    onlineUsers={onlineUsers.map((userId) => userId.toString())}
    // onlineUsers={onlineUsers}
    />
    <div className="flex-1 flex flex-col justify-between p-4 backdrop-blur-xl
    bg-white/5 border border-white/10 rounded-lg ">

           <ChatHeadr user={user} setSidebarOpen={setSidebarOpen}
      isTyping={isTyping}
      onlineUsers={onlineUsers.map((userId) => userId.toString())}/>

      <ChatMessages selectUser={selectUser} messages={messages} loggedInUser={loggedInUser}/>

      <MessageInput selectUser ={selectUser}
       message={message} 
       setMessage={handleTyping}
       handleMsgSend={handleMsgSend}/>
    </div> 
  </div>
      
  )
}

export default Chat
