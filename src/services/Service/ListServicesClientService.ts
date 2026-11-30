import prismaClient from "../../prisma";

interface ServiceRequest {
  userId: string;
  sector?: string;
}

class ListServicesClientService {
  async execute({ userId, sector }: ServiceRequest) {
    const user = userId
      ? await prismaClient.user.findUnique({
          where: {
            id: userId,
          },
        })
      : null;

    const isTerceirize = user?.category === "terceirize";
    const trimmedSector = String(sector || "").trim();

    if (trimmedSector) {
      const sectorServices = await prismaClient.service.findMany({
        where: {
          visible: true,
          sector: {
            equals: trimmedSector,
            mode: "insensitive",
          },
        },
        orderBy: {
          create_at: "asc",
        },
      });

      const formattedSectorServices = sectorServices
        .filter((item) => {
          const targetValue = isTerceirize ? item.value_terceirize : item.value;
          return (
            targetValue !== undefined &&
            targetValue !== null &&
            Number(targetValue) !== 0
          );
        })
        .map((item) => ({
          ...item,
          value: isTerceirize ? item.value_terceirize : item.value,
        }));

      return {
        services: formattedSectorServices,
        balance: user?.balance || 0,
      };
    }

    const servicesFilter: Array<{ id: string }> = [];

    if (user?.services) {
      user.services.split(";").forEach((item) => {
        if (item) {
          servicesFilter.push({
            id: item,
          });
        }
      });
    }

    const services = await prismaClient.service.findMany({
      where:
        user?.services && servicesFilter.length > 0
          ? {
              visible: true,
              OR: servicesFilter,
            }
          : {
              visible: true,
            },
      orderBy: {
        create_at: "asc",
      },
    });

    const assinaturaServices = user
      ? [
          {
            id: "assinatura_pcmso",
            name: "Assinatura PCMSO",
            value: user.value_pcmso,
            value_terceirize: user.value_pcmso,
            comission: 1,
            sector: "Assinatura Documentos SST",
          },
          {
            id: "assinatura_ltcat_atr",
            name: "Assinatura LTCAT com ART",
            value: user.value_ltcat_atr,
            value_terceirize: user.value_ltcat_atr,
            comission: 1,
            sector: "Assinatura Documentos SST",
          },
          {
            id: "assinatura_ltcat_medicor",
            name: "Assinatura LTCAT Assinatura medico ",
            value: user.value_ltcat_medico,
            value_terceirize: user.value_ltcat_medico,
            comission: 1,
            sector: "Assinatura Documentos SST",
          },
          {
            id: "assinatura_pgr_atr",
            name: "Assinatura PGR com ART",
            value: user.value_pgr_atr,
            value_terceirize: user.value_pgr_atr,
            comission: 1,
            sector: "Assinatura Documentos SST",
          },
          {
            id: "assinatura_lip",
            name: "Assinatura LIP",
            value: user.value_lip,
            value_terceirize: user.value_lip,
            comission: 1,
            sector: "Assinatura Documentos SST",
          },
          {
            id: "assinatura_li",
            name: "Assinatura LI",
            value: user.value_li,
            value_terceirize: user.value_li,
            comission: 1,
            sector: "Assinatura Documentos SST",
          },
          {
            id: "assinatura_lp",
            name: "Assinatura LP",
            value: user.value_lp,
            value_terceirize: user.value_lp,
            comission: 1,
            sector: "Assinatura Documentos SST",
          },
        ]
      : [];

    const allServices = [...services, ...assinaturaServices];

    const formattedServices = allServices
      .filter((item) => {
        const targetValue = isTerceirize ? item.value_terceirize : item.value;
        return (
          targetValue !== undefined &&
          targetValue !== null &&
          Number(targetValue) !== 0
        );
      })
      .map((item) => ({
        ...item,
        value: isTerceirize ? item.value_terceirize : item.value,
      }));

    return {
      services: formattedServices,
      balance: user?.balance || 0,
    };
  }
}

export { ListServicesClientService };
