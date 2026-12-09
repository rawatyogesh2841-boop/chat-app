import multer from "multer";
import  { CloudinaryStorage } from "multer-storage-cloudinary"
import cloudinary from "../config/cloud.js";


const storage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
        folder: "chat-images",
        allowed_formats: ["jpg", "jpeg", "png", "gif", "webp"],
        transformation: [{ width: 800, height:600, crop: "limit"},
            {quality: "auto"}
        ],
    } as any,
});

export const uplod = multer({
    storage,
    limits:{
        fileSize: 5*1024*1024,
    },
    fileFilter:(req, file, cd) =>{
        if (file.mimetype.startsWith("image/")){
            cd(null, true);
        }
        else{
            cd(new Error("only img alloud"));
        }
    }
})