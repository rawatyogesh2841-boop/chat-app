import { generatToken } from "../config/gToken.js";
import { publishToQueue } from "../config/rabbitmq.js";
import TryCatch from "../config/TryCatch.js";
import { redisClient } from "../index.js";
import type { AuthRequest } from "../middleware/isAuth.js";
import { User } from "../model/user.js";

export const loginUser =  TryCatch(async(req ,res)=>{
    const email = typeof req.body.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";

    if (!email) {
        res.status(400).json({ message: "Email is required" });
        return;
    }

    const rateLimitKey = `otp:ratelimit:${email}`
    const ratelimit = await redisClient.get(rateLimitKey)
    if (ratelimit){
        res.status(429).json({
            message:"Please wait before requesting another OTP.",
        });
        return;
    }
    const otp = Math.floor(100000 + Math.random() * 900000).toString()

    const otpKey = `otp:${email}`
    await redisClient.set(otpKey, otp,{
        EX: 300,
    });

    await redisClient.set(rateLimitKey, "true",{
        EX:60,
    });

    const message ={
        to: email,
        subject: "your OTP code",
        body: `Your OTP is ${otp}  It is valid for 5 minutes`
    };
    await publishToQueue("send-otp", message)

    res.status(200).json({
        message: "otp send to your mail"
    });
});

export const verifyUser = TryCatch(async(req , res)=>{
    const email = typeof req.body.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";
    const enterOtp = typeof req.body.otp === "string"
        ? req.body.otp.trim()
        : "";

    if (!email || !/^\d{6}$/.test(enterOtp)){
        res.status(400).json({
            message: "A valid email and 6-digit OTP are required.",
        });
        return;
    }

    const otpKey = `otp:${email}`

    const storeOtp = await redisClient.get(otpKey)

    if (!storeOtp || storeOtp !== enterOtp){
        res.status(400).json({
            message: "Invalid otp"
        });
        return;
    }

    await redisClient.del(otpKey)

    let user = await User.findOne({email})

    if (!user){
        const name = email.slice(0,8)
        user = await User.create({name, email});
    }

    const token = generatToken(user)
    res.status(200).json({
        success: true,
        message: "OTP verified successfully",
        user,
        token,
    });
});


export const myProfile = TryCatch(async(req:AuthRequest, res)=>{
    const user = req.user

    res.json(user);
});


export const updateName = TryCatch(async(req:AuthRequest, res)=>{
    const user = await User.findById(req.user?._id)

    if(!user){
        res.status(404).json({
            message: "Plese Login"
        })
        return;
    }
    user.name = req.body.name;

    await user.save();

    const token = generatToken(user)

    res.json({
        message: "User updated",
        user, 
        token
    });
})

export const getallUser = TryCatch(async(req:AuthRequest, res)=>{
    const user = await User.find();

    res.json(user);
})

export const getAUser= TryCatch(async(req, res)=>{
    const user = await User.findById(req.params.id)

      res.json(user);
})