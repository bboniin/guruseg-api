import { hash } from "bcryptjs";
import prismaClient from "../../../prisma";
import S3Storage from "../../../utils/S3Storage";

interface UserMatrizRequest {
  name: string;
  email: string;
  phone_number: string;
  photo: string;
  password: string;
  id: string;
  category: string;
  modules: string;
  sector1_id: string;
  sector2_id: string;
  sector3_id: string;
  sector4_id: string;
  sector5_id: string;
  services: string;
  city: string;
  state: string;
  courses: string;
  leads_enabled: boolean;
  courses_enabled: boolean;
  marketing_enabled: boolean;
  credentials_enabled: boolean;
  sst_prospect_enabled: boolean;
  max_sub_users?: number;
  value_pcmso: number;
  value_ltcat_atr: number;
  value_ltcat_medico: number;
  value_pgr_atr: number;
  value_lip: number;
  value_li: number;
  value_lp: number;
}

class EditAdminUserMatrizService {
  async execute({
    name,
    email,
    city,
    state,
    category,
    sector1_id,
    sector2_id,
    sector3_id,
    sector4_id,
    sector5_id,
    services,
    phone_number,
    photo,
    id,
    password,
    courses,
    leads_enabled,
    courses_enabled,
    marketing_enabled,
    credentials_enabled,
    sst_prospect_enabled,
    max_sub_users,
    value_pcmso,
    value_ltcat_atr,
    value_ltcat_medico,
    value_pgr_atr,
    value_lip,
    value_li,
    value_lp,
    modules,
  }: UserMatrizRequest) {
    const user = await prismaClient.user.findUnique({
      where: {
        id: id,
      },
    });

    if (!user) {
      throw new Error("Usuário Matriz não encontrado");
    }

    if (!email || !name || !category || !phone_number) {
      throw new Error("Preencha todos os campos obrigatórios");
    }

    const userExist = await prismaClient.user.findUnique({
      where: {
        email: email,
      },
    });

    if (userExist) {
      if (userExist.email != user.email) {
        throw new Error("Email já está sendo utilizado");
      }
    }

    let data = {
      name: name,
      email: email,
      category: category,
      phone_number: phone_number,
      sector1_id: sector1_id,
      sector2_id: sector2_id,
      sector3_id: sector3_id,
      sector4_id: sector4_id,
      sector5_id: sector5_id,
      state: state,
      city: city,
      leads_enabled: leads_enabled,
      courses_enabled: courses_enabled,
      marketing_enabled: marketing_enabled,
      credentials_enabled: credentials_enabled,
      sst_prospect_enabled: sst_prospect_enabled,
      ...(max_sub_users !== undefined
        ? { max_sub_users: Math.max(0, Number(max_sub_users) || 0) }
        : {}),
      value_pcmso: value_pcmso,
      value_ltcat_atr: value_ltcat_atr,
      value_ltcat_medico: value_ltcat_medico,
      value_pgr_atr: value_pgr_atr,
      value_lip: value_lip,
      value_li: value_li,
      value_lp: value_lp,
      services: services,
      modules: modules,
      courses: courses,
    };

    if (password) {
      const passwordHash = await hash(password, 8);
      data["password"] = passwordHash;
    }

    if (photo) {
      const s3Storage = new S3Storage();

      if (user["photo"]) {
        await s3Storage.deleteFile(user["photo"]);
      }

      const upload = await s3Storage.saveFile(photo);

      data["photo"] = upload;
    }

    const userRes = await prismaClient.user.update({
      where: {
        id: id,
      },
      data: data,
    });

    const s3Storage = new S3Storage();
    if (userRes.photo) {
      userRes["photo_url"] = await s3Storage.getTemporaryUrl(
        userRes.photo,
        245,
      );
    }
    return userRes;
  }
}

export { EditAdminUserMatrizService };
