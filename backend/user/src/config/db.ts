import mongoose from "mongoose";

const connectDB = async() =>{
    const url = process.env.MONGO_URL;

    if (!url){
        throw new Error("mongo_url is not definr")
    }

    try{
        await mongoose.connect(url,{
        dbName:"chat-app"
    })
    console.log("connect DB");
    

    }catch(error){
        console.error("failed to connect to mongodb",error);
        process.exit(1)
    }
}

export default connectDB



