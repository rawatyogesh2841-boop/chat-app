import mongoose,{Document, Schema} from "mongoose";


export interface IChat extends Document{
    user: string[];
    letestMsg:{
        text: string;
        sender: string;
    };
    createdAt: Date;
    updateAt: Date;
}

const schema: Schema<IChat> = new Schema({
    user: [{type: String, required: true}],
    letestMsg:{
        text: String,
        sender: String
    }
},{
    timestamps: true
});

export const Chat = mongoose.model<IChat>("Chat", schema)