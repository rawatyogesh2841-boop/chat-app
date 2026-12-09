import type { NextFunction, Request, Response } from "express";
import type { IUser } from "../model/user.js";
import jwt, { type JwtPayload } from "jsonwebtoken"

export interface AuthRequest extends Request{
    user?: IUser | null;
}

export const isAuth = async(req:AuthRequest, res: Response, next:NextFunction ):
Promise<void> =>{
    try{
        const authHeader = req.headers.authorization

        if(!authHeader ||!authHeader.startsWith("Bearer ")){
            res.status(401).json({
                message: "Plese Login - No authHeader",
            })
            return;
        }

        const token = authHeader.split(" ")[1] as string
        const decodeValue = jwt.verify(token, process.env.jwt_SECRET as string) as JwtPayload

        if(!decodeValue || !decodeValue.user ){
            res.status(401).json({
                message:"Invalid tokenn"
            })
            return;
        }
      req.user = decodeValue.user;
      next();
    }catch(err){
        res.status(401).json({
            message: "Plese llogin - jwt error",
        })
        
    }
}