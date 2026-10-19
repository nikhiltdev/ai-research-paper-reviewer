import mongoose from "mongoose"


export async function connectionDB()
{
    try{
        await mongoose.connect(process.env.MONGO_URL)
        console.log("connection done DB")
    }catch(err)
    {
        console.log(err)
    }
}