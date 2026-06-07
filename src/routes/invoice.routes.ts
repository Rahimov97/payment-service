import { Router } from 'express'
import {
  createInvoiceController,
  getInvoiceController
} from '../controllers/invoice.controller'

export const invoiceRoutes = Router()

invoiceRoutes.post('/', createInvoiceController)
invoiceRoutes.get('/:id', getInvoiceController)