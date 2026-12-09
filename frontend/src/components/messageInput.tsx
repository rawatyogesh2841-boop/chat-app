import { Loader2, Paperclip, Send, X } from 'lucide-react';
import React, { useState } from 'react'


interface MessageInputProps {
    selectUser: string | null;
    message: string;
    setMessage: (message: string) => void;
    handleMsgSend: (e:any, imageFile?:File | null) => void;  
}

const MessageInput = ({
    selectUser,
    message, 
    setMessage, 
    handleMsgSend
}:MessageInputProps) => {

    const [imageFile, setImageFile] = useState<File | null>(null)
    const [isUplod, setIsUplod] = useState(false)

    const handleSubmit =async (e:any) => {
        e.preventDefault();
        if(!message.trim() && !imageFile) return;

        setIsUplod(true)
        await handleMsgSend(e, imageFile);
        setImageFile(null)
        setIsUplod(false)

    }
    if(!selectUser) return null;
  return (
    <form onSubmit={handleSubmit} className='flex w-full shrink-0 flex-col gap-2 border-t border-gray-700 p-3'>
        {
            imageFile && (<div className="relative w-fit">
                <img src={URL.createObjectURL(imageFile)} alt="preview"
                className='h-24 w-24 rounded-lg border border-gray-600 object-cover'/>
                <button type='button' className="absolute top-2 -right-2 bg-black
                rounded-full p-1"
                onClick={()=>setImageFile(null)}>
                    <X className='w-4 h-4 text-white'/>
                </button> 
            </div>
        )}
        <div className="flex w-full min-w-0 items-center gap-2">
            <label className='flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-gray-700 px-0 py-0 transition-colors hover:bg-gray-600'>
                <Paperclip size={18} className='text-gray-300'/>
                <input type="file" accept='image/*' className='hidden'
                onChange={(e)=>{
                    const file = e.target.files?.[0];
                    if(file && file.type.startsWith('image/')){
                        setImageFile(file)
                    }
                }}
                />
            </label>
            <input type="text" placeholder={imageFile ?"add a caption..." : "Type a message..."}
            className='min-w-0 flex-1 rounded-lg bg-gray-700 px-3 py-2.5
            text-white outline-none placeholder-gray-400 focus:ring-2 focus:ring-blue-500'
            value={message}
            onChange={(e)=> setMessage(e.target.value)}/>
            <button type='submit' disabled={(!imageFile && !message) || isUplod}
            className='flex size-10 shrink-0 items-center justify-center rounded-lg bg-blue-500
            text-white transition-colors hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50'>
                {
                    isUplod ?(
                         <Loader2 className="w-4 h-4 animate-spin"/> 
                    ):(
                         <Send className='w-4 h-4'/>
                )}
            </button>
        </div>
    </form>
  )
}

export default MessageInput