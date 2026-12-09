import express from "express";
import dotenv from "dotenv"
import connectDB from "./config/db.js";
import {createClient} from "redis"
import UserRoutes from "./routs/user.js";
import { connectRBMQ } from "./config/rabbitmq.js";
import cors from "cors"

dotenv.config({path:".env"});



 connectDB();
 connectRBMQ();

const redisUrl = process.env.REDIS_URL;
if (!redisUrl) {
    throw new Error("REDIS_URL is not configured");
}
export const redisClient = createClient({ url: redisUrl });
redisClient.connect().then(()=>console.log("connect to redis")).catch(console.error);


const app = express()

app.use(express.json());
app.use(cors())

app.use("/api/v1", UserRoutes ); 


const port = process.env.PORT || 5000


app.listen(port , ()=>{
    console.log(`server run on ${port}`);
    
})