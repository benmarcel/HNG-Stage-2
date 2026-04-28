import { githubAuthController, getNewAccessTokenController, startGithubAuth, cliTokenExchange } from "../../controller/auth.controller";

import express from 'express';

const authRouter = express.Router();

authRouter.get('/callback', githubAuthController);
authRouter.post('/token/refresh', getNewAccessTokenController);
authRouter.get('/login', startGithubAuth);
authRouter.post('/cli/token', cliTokenExchange);

export default authRouter;
