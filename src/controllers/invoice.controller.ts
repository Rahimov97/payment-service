import { NextFunction, Request, Response } from 'express'
import { z } from 'zod'
import { createInvoice, getInvoiceById } from '../services/invoice.service'

const createInvoiceSchema = z.object({
  amount: z.union([z.string(), z.number()]),
  currency: z.string().length(3),
  merchantId: z.string().min(1)
})

export async function createInvoiceController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const input = createInvoiceSchema.parse(req.body)
    const result = await createInvoice(input)

    res.status(201).json(result)
  } catch (error) {
    next(error)
  }
}

export async function getInvoiceController(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await getInvoiceById(req.params.id)

    res.json(result)
  } catch (error) {
    next(error)
  }
}