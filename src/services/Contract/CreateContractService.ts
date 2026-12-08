import prismaClient from "../../prisma";

interface ContractrRequest {
  userId: string;
  name: string;
  company: string;
  contact: string;
  consultant: string;
  phone_number: string;
  banking: string;
  lifes: number;
  life_value: number;
  initial_value?: number | null;
  min_value_monthly?: number | null;
  discount: number;
  lead_id: string;
  service_name: string;
  service_value: number;
  service_description: string;
  services_gestao: string;
  is_crm: boolean;
  services: Array<[]>;
}

class CreateContractService {
  async execute({
    userId,
    life_value,
    is_crm,
    lead_id,
    initial_value,
    min_value_monthly,
    services_gestao,
    services,
    lifes,
    name,
    company,
    contact,
    consultant,
    phone_number,
    banking,
    discount,
    service_name,
    service_value,
    service_description,
  }: ContractrRequest) {
    if (
      !name ||
      !company ||
      !contact ||
      !consultant ||
      !phone_number ||
      !banking
    ) {
      throw new Error("Preencha as informações básicas do contrato");
    }

    const servicesList = Array.isArray(services) ? services : [];
    const parsedLifes = Number(lifes) || 0;
    const parsedLifeValue = Number(life_value) || 0;
    const parsedInitialValue = Number(initial_value) || 0;
    const parsedDiscount = Number(discount) || 0;
    const parsedServiceValue = Number(service_value) || 0;
    const trimmedServiceName = service_name ? String(service_name).trim() : "";
    const hasExtraService = Boolean(
      trimmedServiceName && parsedServiceValue > 0,
    );
    const hasPartialExtraService =
      (!trimmedServiceName && parsedServiceValue > 0) ||
      (Boolean(trimmedServiceName) && parsedServiceValue <= 0);
    const parseNumeric = (val: any) => {
      if (val === null || val === undefined || val === "") return 0;
      if (typeof val === "number") return isNaN(val) ? 0 : val;
      const str = String(val).trim();
      if (!str) return 0;
      const normalized =
        str.includes(",") && str.includes(".")
          ? str.replace(/\./g, "").replace(",", ".")
          : str.replace(",", ".");
      const parsed = parseFloat(normalized);
      return isNaN(parsed) ? 0 : parsed;
    };
    const parsedMinValueMonthly = Math.max(0, parseNumeric(min_value_monthly));
    const hasGestaoMensal = parsedLifes > 0 && parsedLifeValue > 0;

    if (hasPartialExtraService) {
      throw new Error(
        "Adicionando serviço extra, é obrigatório preencher nome e valor.",
      );
    }

    if (servicesList.length == 0 && !hasExtraService && !hasGestaoMensal) {
      throw new Error("Preencha pelo menos um serviço ou a Gestão Mensal");
    }

    let newContract: any = {
      user_id: userId,
      name,
      company,
      contact,
      consultant,
      phone_number,
      banking,
      lead_id: lead_id || null,
      is_crm,
      status: "aguardando",
    };

    if (hasGestaoMensal) {
      newContract["lifes"] = Math.trunc(parsedLifes);
      newContract["life_value"] = parsedLifeValue;
      newContract["initial_value"] = parsedInitialValue;
      newContract["services_gestao"] = services_gestao || "";
      newContract["min_value_monthly"] = parsedMinValueMonthly;
      newContract["value_monthly"] = 0;
    } else {
      newContract["lifes"] = 0;
      newContract["life_value"] = 0;
      newContract["initial_value"] = 0;
      newContract["services_gestao"] = "";
      newContract["min_value_monthly"] = 0;
      newContract["value_monthly"] = 0;
    }

    if (servicesList.length != 0 || hasExtraService) {
      newContract["discount"] = Math.trunc(parsedDiscount);
      newContract["service_name"] = hasExtraService ? trimmedServiceName : "";
      newContract["service_value"] = hasExtraService ? parsedServiceValue : 0;
      newContract["service_description"] = hasExtraService
        ? service_description || ""
        : "";
    }

    const contract = await prismaClient.contract.create({
      data: newContract,
    });

    contract["services"] = [];

    if (servicesList.length != 0) {
      await Promise.all(
        servicesList.map(async (data) => {
          const itemcontract = await prismaClient.contractServices.create({
            data: {
              amount: parseInt(data["amount"]),
              contract_id: contract.id,
              name: data["name"],
              value: parseFloat(data["value"]),
              description: data["description"],
            },
          });
          contract["services"].push(itemcontract);
        }),
      );
    }

    if (lead_id && is_crm) {
      let valueContract = 0;
      contract["services"].map((item) => {
        valueContract += item.amount * item.value;
      });
      if (contract.service_value) {
        valueContract += contract.service_value;
      }
      if (contract.discount) {
        valueContract -= contract.discount;
      }
      await prismaClient.historic.create({
        data: {
          lead_id: lead_id,
          name: "Proposta enviada para o lead",
        },
      });

      await prismaClient.lead.update({
        where: {
          id: lead_id,
        },
        data: {
          contract_id: contract.id,
          status: "Proposta Enviada",
          value: valueContract,
          update_at: new Date(),
        },
      });
    }

    return contract;
  }
}

export { CreateContractService };
