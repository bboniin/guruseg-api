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
  service_name: string;
  service_value: number;
  service_description: string;
  services_gestao: string;
  contract_id: string;
  services: Array<[]>;
}

class EditContractService {
  async execute({
    userId,
    life_value,
    contract_id,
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
    const contractGet = await prismaClient.contract.findFirst({
      where: {
        id: contract_id,
        user_id: userId,
      },
    });

    if (!contractGet) {
      throw new Error("Contrato não encontrado");
    }

    if (contractGet.status == "assinado") {
      throw new Error("Contrato já foi assinado");
    }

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

    let editContract: any = {
      user_id: userId,
      name,
      company,
      contact,
      consultant,
      phone_number,
      banking,
      status:
        contractGet.status == "negociacao" ? "aguardando" : contractGet.status,
    };

    if (hasGestaoMensal) {
      editContract["lifes"] = Math.trunc(parsedLifes);
      editContract["life_value"] = parsedLifeValue;
      editContract["initial_value"] = parsedInitialValue;
      editContract["services_gestao"] = services_gestao || "";
      editContract["min_value_monthly"] = parsedMinValueMonthly;
    } else {
      editContract["lifes"] = 0;
      editContract["life_value"] = 0;
      editContract["initial_value"] = 0;
      editContract["services_gestao"] = "";
      editContract["min_value_monthly"] = 0;
    }

    if (servicesList.length != 0 || hasExtraService) {
      editContract["discount"] = Math.trunc(parsedDiscount);
      editContract["service_name"] = hasExtraService ? trimmedServiceName : "";
      editContract["service_value"] = hasExtraService ? parsedServiceValue : 0;
      editContract["service_description"] = hasExtraService
        ? service_description || ""
        : "";
    } else {
      editContract["discount"] = 0;
      editContract["service_name"] = "";
      editContract["service_value"] = 0;
      editContract["service_description"] = "";
    }

    const contract = await prismaClient.contract.update({
      where: {
        id: contract_id,
      },
      data: editContract,
      include: {
        services: true,
      },
    });

    const arraysDelete = contract.services.filter(
      (item) => !servicesList.some((data) => item.id === data["id"]),
    );

    await Promise.all(
      arraysDelete.map(
        async (item) =>
          await prismaClient.contractServices.delete({
            where: {
              id: item.id,
            },
          }),
      ),
    );

    contract["services"] = [];

    if (servicesList.length != 0) {
      await Promise.all(
        servicesList.map(async (data) => {
          if (data["id"]) {
            const itemcontract = await prismaClient.contractServices.update({
              where: {
                id: data["id"],
              },
              data: {
                amount: parseInt(data["amount"]),
                contract_id: contract.id,
                name: data["name"],
                value: parseFloat(data["value"]),
                description: data["description"],
              },
            });
            contract["services"].push(itemcontract);
          } else {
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
          }
        }),
      );
    }

    if (contractGet.lead_id && contractGet.is_crm) {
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
      let data = {
        contract_id: contract.id,
        value: valueContract,
        update_at: new Date(),
      };

      if (contractGet.status == "negociacao") {
        data["status"] = "Proposta Enviada";

        await prismaClient.historic.create({
          data: {
            lead_id: contractGet.lead_id,
            name: "Proposta enviada após negociação",
          },
        });
      }

      await prismaClient.lead.update({
        where: {
          id: contractGet.lead_id,
        },
        data: data,
      });
    }

    return contract;
  }
}

export { EditContractService };
