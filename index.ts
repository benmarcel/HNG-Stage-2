import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { getAllProfilesController, searchProfilesController  } from './controller/profile.controller';
import { globalErrorHandler } from './middleware/globalErrorHandler';
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors(
  {
    origin: '*', 
    methods: ['GET'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }
));
app.use(express.json());

app.get('/', (req, res) => {
  res.send('Hello, Insighta Intelligence Engine!');
});

app.get('/api/profiles', getAllProfilesController);
app.get('/api/profiles/search', searchProfilesController);

app.use(globalErrorHandler);

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});