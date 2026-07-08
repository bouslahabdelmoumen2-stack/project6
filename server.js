const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http);
const path = require('path');
const multer = require('multer');
const session = require('express-session');
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/static', express.static(path.join(__dirname, 'static')));

app.use(session({
    secret: 'bobo_secret_key',
    resave: false,
    saveUninitialized: true
}));

app.use(passport.initialize());
app.use(passport.session());

passport.serializeUser((user, done) => done(null, user));
passport.deserializeUser((user, done) => done(null, user));

// جلب مفاتيح قوقل المربوطة بـ Render
const CLIENT_ID = process.env.GOOGLE_CLIENT_ID || 'dummy_id';
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || 'dummy_secret';

passport.use(new GoogleStrategy({
    clientID: CLIENT_ID,
    clientSecret: CLIENT_SECRET,
    callbackURL: "https://project6-rc5g.onrender.com/auth/google/callback"
  },
  (accessToken, refreshToken, profile, done) => {
    return done(null, profile);
  }
));

// إعداد مجلد الميديا
const storage = multer.diskStorage({
    destination: './static/uploads/',
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

// مسارات الصفحات الأساسية لـ bobo
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'templates/login.html')));
app.get('/feed', (req, res) => res.sendFile(path.join(__dirname, 'templates/feed.html')));
app.get('/messenger', (req, res) => res.sendFile(path.join(__dirname, 'templates/messenger.html')));
app.get('/reels', (req, res) => res.sendFile(path.join(__dirname, 'templates/reels.html')));

// مسارات تسجيل الدخول بقوقل
app.get('/auth/google', passport.authenticate('google', { scope: ['profile', 'email'] }));
app.get('/auth/google/callback', 
  passport.authenticate('google', { failureRedirect: '/' }),
  (req, res) => { res.redirect('/feed'); }
);

// نظام البوستات والريلز والمراسلة الفورية
let posts = [];
app.post('/api/posts', (req, res) => {
    const newPost = { text: req.body.text || '', likes: 0 };
    posts.unshift(newPost);
    io.emit('new_post_broadcast', newPost);
    res.json({ success: true });
});

io.on('connection', (socket) => {
    socket.on('join_bobo', (username) => { socket.username = username; });
    socket.on('chat_message', (msg) => {
        io.emit('chat_message_broadcast', { user: socket.username || 'مستخدم', message: msg });
    });
    socket.on('initiate_call', () => { socket.broadcast.emit('incoming_call'); });
    socket.on('accept_call', () => { socket.broadcast.emit('call_accepted'); });
    socket.on('decline_call', () => { socket.broadcast.emit('call_declined'); });
});

const PORT = process.env.PORT || 5000;
http.listen(PORT, () => console.log(`Server running on port ${PORT}`));