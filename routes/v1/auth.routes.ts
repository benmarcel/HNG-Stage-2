import { githubAuthController, getNewAccessTokenController, startGithubAuth, cliTokenExchange, getMe, logout } from "../../controller/auth.controller";
import isAuthenticated from "../../middleware/isAuthenticated";
import express from 'express';

const authRouter = express.Router();

authRouter.get('/callback', githubAuthController);
authRouter.post('/token/refresh', getNewAccessTokenController);
authRouter.get('/github', startGithubAuth);
authRouter.post('/cli/token', cliTokenExchange);
authRouter.get('/me', isAuthenticated, getMe);
authRouter.post('/logout', logout);

export default authRouter;
