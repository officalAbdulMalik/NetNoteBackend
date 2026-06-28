const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    passwordHash: {
        type: String,
        select: false
    },
    authProvider: {
        type: String,
        enum: ['email', 'google', 'apple'],
        default: 'email'
    },
    providerId: {
        type: String,
        index: true,
        sparse: true
    },
    passwordResetToken: {
        type: String,
        select: false
    },
    passwordResetExpires: {
        type: Date,
        select: false
    },
    fullName: {
        type: String,
        trim: true
    },
    avatarUrl: {
        type: String
    },
    activeChildId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Child'
    },
    phone: {
        type: String
    },
    language: {
        type: String,
        default: 'English'
    },
    isPremium: {
        type: Boolean,
        default: false
    },
    isActive: {
        type: Boolean,
        default: true
    },
    // Registered device tokens for push notifications (FCM). One user may have
    // multiple devices; dead/unregistered tokens are pruned on send.
    fcmTokens: {
        type: [String],
        default: []
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: false
});

userSchema.pre('save', async function (next) {
    if (this.isModified('passwordHash')) {
        this.passwordHash = await bcrypt.hash(this.passwordHash, 12);
    }
    this.updatedAt = Date.now();
    next();
});

userSchema.methods.comparePassword = async function (plain) {
    if (!this.passwordHash) return false;
    return bcrypt.compare(plain, this.passwordHash);
};

userSchema.methods.toJSON = function () {
    const user = this.toObject();
    delete user.passwordHash;
    return user;
};

module.exports = mongoose.model('User', userSchema);
