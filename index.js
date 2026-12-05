const express=require('express');
const app = express();
const mongoose = require('mongoose');
const passportLocalMongoose = require('passport-local-mongoose').default;
const passport = require('passport');

const UserDetail = new mongoose.Schema({
    username: { type: String, required: true, unique: true }
});

UserDetail.plugin(passportLocalMongoose);
const UserDetails = mongoose.model('userInfo', UserDetail, 'userInfo');
passport.use(UserDetails.createStrategy());
passport.serializeUser(UserDetails.serializeUser());
passport.deserializeUser(UserDetails.deserializeUser());

app.use(express.json());

const bodyParser = require('body-parser');
const expressSession = require('express-session')({
    secret: 'ss',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, maxAge: 60000 } // 1 hour
    });

app.use(bodyParser.json());    
app.use(bodyParser.urlencoded({ extended: true }));
app.use(expressSession);
app.use('/css', express.static(__dirname + '/css'));

app.use(passport.initialize());
app.use(passport.session());

const connectEnsureLogin = require('connect-ensure-login');    
app.post('/login', (req, res, next) => {
     passport.authenticate('local',
          (err, user, info) => {
            if (err) { return next(err); }
            if (!user) { return res.redirect('/login?info= ' + info); }
            req.logIn(user, function(err) {
              if (err) { return next(err); }
              return res.redirect('/');
            });
          })(req, res, next);
    });


app.get('/login', (req, res) => {
    res.sendFile('login.html', { root: __dirname });
    }); 

app.get('/', connectEnsureLogin.ensureLoggedIn(), (req, res) => {
    res.sendFile('index.html', { root: __dirname });
});

app.get('/private', (req, res) => {
    res.sendFile('private.html', { root: __dirname });
});

app.get('/user', 
    connectEnsureLogin.ensureLoggedIn(),
    (req, res) => res.send({user: req.user})
    );

app.get('/logout', (req, res, next) => {
    req.logout((err) => {
        if (err) { return next(err); }
        res.redirect('/login');
    });
});

const port = process.env.PORT || 3000;
const seedUsers = [
    { username: 'paul', password: 'paul' },
    { username: 'joy', password: 'joy' },
    { username: 'ray', password: 'ray' }
];

async function start() {
    try {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/MyDatabase');

        for (const seedUser of seedUsers) {
            const existingUser = await UserDetails.findByUsername(seedUser.username);
            if (!existingUser) {
                await UserDetails.register(
                    { username: seedUser.username, active: false },
                    seedUser.password
                );
            }
        }

        app.listen(port, () => {
            console.log('App listening on port ' + port);
        });
    } catch (error) {
        console.error('Unable to start authentication app:', error);
        process.exitCode = 1;
    }
}

start();
