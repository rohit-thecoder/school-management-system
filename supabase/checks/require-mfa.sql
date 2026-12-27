-- Owner only. Verify Auth TOTP enrollment, verification and recovery BEFORE enforcing on all users.
update office.login_policy set require_mfa=true where singleton returning require_mfa;
