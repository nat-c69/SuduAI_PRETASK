const express = require('express');
const bcrypt  = require('bcrypt');

module.exports = (db, checkLoggedIn) => {
  const router = express.Router();

  router.get('/login', (req, res) => {
    if (req.session.loggedin) return res.redirect('/dashboard');

    const error = req.session.error || null;
    req.session.error = null;
    res.render('login', { error, hideNav: true });
  });

  router.post('/login', (req, res) => {
    const { user_email, user_password } = req.body;

    if (!user_email || !user_password) {
      return res.render('login', { error: 'Please enter your email and password.', hideNav: true });
    }

    db.query(
      'SELECT * FROM user WHERE email = ?',
      [user_email],
      (err, results) => {
        if (err) return res.render('login', { error: 'Database error. Please try again.', hideNav: true });

        if (!results.length) {
          return res.render('login', { error: 'Invalid credentials.', hideNav: true });
        }
        const user = results[0];

        const storedHash = user.user_password || user.password || null;

        if (!storedHash) {
          return res.render('login', { error: 'Database error. Please try again.', hideNav: true });
        }

        bcrypt.compare(user_password, storedHash, (err, match) => {
          if (err) return res.render('login', { error: 'Database error. Please try again.', hideNav: true });
          if (!match) return res.render('login', { error: 'Incorrect email and/or password.', hideNav: true });

          req.session.loggedin = true;
          req.session.user_id = user.id;
          req.session.username = user.username;
          req.session.email = user.email;
          req.session.profile_picture = user.profile_picture || null;

          db.query(
            `SELECT p.id, p.name FROM projects p
             JOIN project_invites pi ON pi.project_id = p.id
             WHERE pi.username = ? AND pi.status = 'accepted'
             ORDER BY p.created_at DESC
             LIMIT 1`,
            [user.username],
            (err, projRows) => {
              if (!err && projRows.length) {
                req.session.activeProjectId   = projRows[0].id;
                req.session.activeProjectName = projRows[0].name;
              }
              res.redirect('/dashboard');
            }
          );
        });
      }
    );
  });

  router.get('/logout', (req, res) => {
    req.session.destroy(() => res.redirect('/login'));
  });

  return router;
};
