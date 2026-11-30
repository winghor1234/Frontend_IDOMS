import type { en } from './en'

export const lo: typeof en = {
  shared: {
    copy: { action: 'ສຳເນົາ' },
  },
  device: {
    type: {
      desktop: 'ຄອມພິວເຕີ',
      mobile: 'ໂທລະສັບ',
      tablet: 'ແທັບເລັດ',
      tv: 'ໂທລະທັດ',
      bot: 'ໂປຣແກຣມອັດຕະໂນມັດ',
      unknown: 'ອຸປະກອນທີ່ບໍ່ຮູ້ຈັກ',
    },
    network: {
      LOOPBACK: 'ເຄື່ອງນີ້',
      PRIVATE: 'ເຄືອຂ່າຍພາຍໃນ',
      PUBLIC: 'ອິນເຕີເນັດສາທາລະນະ',
      unknown: 'ເຄືອຂ່າຍທີ່ບໍ່ຮູ້ຈັກ',
    },
    loginMethod: {
      PASSWORD: 'ລະຫັດຜ່ານ',
      MFA_TOTP: 'ລະຫັດຜ່ານ + ລະຫັດ 2FA',
      RECOVERY_CODE: 'ລະຫັດຜ່ານ + ລະຫັດກູ້ຄືນ',
      INVITE: 'ລິ້ງເຊີນ',
      REGISTER: 'ສະໝັກໃໝ່',
      PLATFORM: 'ຄອນໂຊລແພລດຟອມ',
    },
    clientApp: {
      'nafri-portal': 'ໜ້າຈັດການ',
      'hankha-vendor-portal': 'ໜ້າຈັດການ',
      'hankha-admin-platform': 'ຄອນໂຊລແພລດຟອມ',
    },
    field: {
      ip: 'ທີ່ຢູ່ IP',
      browser: 'ບຣາວເຊີ',
      system: 'ລະບົບ',
      engine: 'ເອັນຈິນ',
      model: 'ລຸ້ນ',
      appVersion: 'ເວີຊັນແອັບ',
    },
  },
}
