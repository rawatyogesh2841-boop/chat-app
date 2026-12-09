import amqp from "amqplib";
import dotenv from "dotenv";
dotenv.config();

let channel : amqp.Channel;


export const connectRBMQ = async()=>{
    try{
      const connection = await amqp.connect({
        
         protocol:"amqp",
        hostname: process.env.RabbitMQ_HOST as string,
        port: Number(process.env.MQ_PORT) || 5672,
        username: process.env.MQ_UserName as string,
        password: process.env.MQ_Password as string

      })

        channel = await connection.createChannel()
        console.log("👌 rabbitmq connect");
        

    }catch(error:any){
   console.error(error);
   console.error(error.message);
}
};

export const publishToQueue = async (queueName: string, message: any)=>{
    if(!channel){
        console.log("RabbitMQ channel can't initalized");
        return;
    }

    await channel.assertQueue(queueName, {durable:true})
    channel.sendToQueue(queueName, Buffer.from(JSON.stringify(message)),{
        persistent:true,
    });
}



