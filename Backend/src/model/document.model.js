import mongoose from "mongoose"

const documentSchema = new mongoose.Schema({
    user : {
        type : mongoose.Schema.Types.ObjectId,
        ref : 'User',
        required : true
    },
    title : {
        type : String ,
        required : true,
        trim: true,
        minlength: 1,
        maxlength: 200,
    },
    fileUrl : {
        type : String ,
        required : true
    },
    fileId: {
        type: String,
        default: null,
    },
    filePath: {
        type: String,
        default: null,
    },
    ingestionStatus: {
        type: String,
        enum: ["uploaded", "extracting", "indexing", "completed", "failed"],
        default: "uploaded",
        index: true,
    },
    ingestionError: {
        type: String,
        maxlength: 500,
        default: null,
    },
    deletionStatus: {
        type: String,
        enum: ["active", "pending"],
        default: "active",
        index: true,
    },
    reviewGenerationStatus: {
        type: String,
        enum: ["idle", "pending"],
        default: "idle",
    },
    reviewGenerationStartedAt: {
        type: Date,
        default: null,
    }
} , {timestamps:true})

documentSchema.index({ user: 1, createdAt: -1 });

const documentModel = mongoose.model("Document" , documentSchema)

export default documentModel