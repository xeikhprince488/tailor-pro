import { prisma } from '../config/prisma.js';

export class SettingsService {
  async getAllSettings() {
    const records = await prisma.settings.findMany();
    const settingsMap: Record<string, string> = {};
    records.forEach((s) => {
      settingsMap[s.key] = s.value;
    });
    return settingsMap;
  }

  async getSettingByKey(key: string) {
    return prisma.settings.findUnique({
      where: { key },
    });
  }

  async updateSetting(key: string, value: string, category = 'general') {
    return prisma.settings.upsert({
      where: { key },
      update: { value, category },
      create: { key, value, category },
    });
  }

  async updateMultipleSettings(settings: Record<string, string>, category = 'general') {
    const promises = Object.entries(settings).map(([key, value]) =>
      prisma.settings.upsert({
        where: { key },
        update: { value: String(value), category },
        create: { key, value: String(value), category },
      })
    );
    return Promise.all(promises);
  }
}

export const settingsService = new SettingsService();
