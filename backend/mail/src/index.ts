import express from "express";
import dotenv from "dotenv";
import { startSandOtpconsumer } from "./consumer.js";

dotenv.config();

startSandOtpconsumer();

const app = express();


app.listen(process.env.PORT, ()=>{
    console.log(`server run on ${process.env.PORT}`);
    
});

