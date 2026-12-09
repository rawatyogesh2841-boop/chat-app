import amqp from "amqplib";
import nodemailer from "nodemailer";
import dotenv from "dotenv"

dotenv.config();

export const startSandOtpconsumer = async()=>{
    try{
        const connection = await amqp.connect({
             protocol:"amqp",
            hostname: process.env.RabbitMQ_HOST as string ,
            port: Number(process.env.MQ_PORT) || 5672,
            username: process.env.MQ_UserName as string,
            password: process.env.MQ_Password as string
        });

        const channel = await connection.createChannel()

        const queueName = "send-otp"

        await channel.assertQueue(queueName, {durable: true});

        console.log("✅ Mail services start for otp email");

        channel.consume(queueName, async(msg)=>{
            if(msg){
                try{
                    const {to, subject, body} = JSON.parse(msg.content.toString())

                    const transporter = nodemailer.createTransport({
                        host: "smtp.gmail.com",
                        port: 465,
                        auth:{
                            user:process.env.USER,
                            pass: process.env.PASSWORd,
                        },
                    })

                    await transporter.sendMail({
                        from:"chat-App",
                        to,
                        subject,
                        text: body,
                    });
                    console.log(`OTP mail sent to ${to}`);
                    channel.ack(msg)
                    
                }catch(err){
                      console.log("feaild to send otp", err);
                }
            }
        })
        

    }catch(error){
        console.log("feaild to connect to rabbitMq", error);
    }
}