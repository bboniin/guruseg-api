import { Request, Response } from 'express';
import { EditContractService } from '../../services/Contract/EditContractService';

class EditContractController {
    async handle(req: Request, res: Response) {
        const { id } = req.params

        const { services, lifes, name, services_gestao, company, contact, consultant, phone_number, banking, discount, service_name, service_value, service_description, life_value, initial_value, min_value_monthly } = req.body

        let userId = req.userId

        const editContractService = new EditContractService

        const order = await editContractService.execute({
            userId, services, contract_id: id, lifes, name, services_gestao, company, contact, consultant, phone_number, banking, discount, service_name, service_value, service_description, life_value, initial_value, min_value_monthly
        })

        return res.json(order)
    }
}

export { EditContractController } 