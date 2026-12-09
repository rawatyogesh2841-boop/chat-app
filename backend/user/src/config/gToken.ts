import jwt from "jsonwebtoken";
import dotenv from "dotenv"

dotenv.config();

const jwt_SECRET = process.env.jwt_SECRET as string;

export const generatToken =(user: any) =>{
    return jwt.sign({user}, jwt_SECRET,{expiresIn: "15d"});
}
