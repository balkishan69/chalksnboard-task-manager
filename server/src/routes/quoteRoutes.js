import { Router } from 'express';
import { getQuoteOfTheDay } from '../controllers/quoteController.js';

const router = Router();

router.get('/', getQuoteOfTheDay);

export default router;
