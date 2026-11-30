import type { ExportDataI18nBundle } from './en'

export const lo: ExportDataI18nBundle = {
  exportData: {
    dates: {
      title: 'ຊ່ວງວັນທີ',
      description: 'ນຳໃຊ້ກັບທຸກລາຍການຂ້າງລຸ່ມ.',
      rangeLabel: 'ລະຫວ່າງ',
      placeholder: 'ວັນທີໃດກໍໄດ້',
      targetLabel: 'ທຽບກັບ',
      targetCreated: 'ວັນທີສ້າງ',
      targetUpdated: 'ແກ້ໄຂຫຼ້າສຸດ',
      openEnded:
        'ປ່ອຍຂ້າງໃດຂ້າງໜຶ່ງວ່າງໄວ້ເພື່ອໃຫ້ເປັນຊ່ວງເປີດ — ທັງໝົດຫຼັງວັນທີເລີ່ມ ຫຼື ທັງໝົດກ່ອນວັນທີສິ້ນສຸດ.',
      noDates: '{{entities}} ບໍ່ມີວັນທີ — ສົ່ງອອກທັງໝົດ.',
    },
    presets: {
      today: 'ມື້ນີ້',
      last7: '7 ມື້ຜ່ານມາ',
      last30: '30 ມື້ຜ່ານມາ',
      thisMonth: 'ເດືອນນີ້',
      lastMonth: 'ເດືອນແລ້ວ',
      last90: '90 ມື້ຜ່ານມາ',
      clear: 'ວັນທີໃດກໍໄດ້',
    },
    section: {
      include: 'ລວມ {{name}}',
      matched: '{{matched}} ຈາກ {{total}}',
      loading: 'ກຳລັງໂຫຼດ {{loaded}}…',
      failed: 'ໂຫຼດບໍ່ສຳເລັດ',
      retry: 'ລອງໃໝ່',
      filterCount_one: '{{count}} ຕົວກັ່ນຕອງ',
      filterCount_other: '{{count}} ຕົວກັ່ນຕອງ',
      noPermission: 'ທ່ານບໍ່ມີສິດເຂົ້າເຖິງໂມດູນນີ້.',
      excluded: 'ບໍ່ລວມໃນການສົ່ງອອກ',
      noDateField: 'ລາຍການນີ້ບໍ່ມີວັນທີ — ຊ່ວງວັນທີຂ້າງເທິງບໍ່ນຳໃຊ້ກັບມັນ.',
      truncated:
        'ໂຫຼດພຽງ {{limit}} ແຖວທຳອິດເທົ່ານັ້ນ. ຈຳກັດຕົວກັ່ນຕອງໃຫ້ແຄບລົງເພື່ອໃຫ້ແນ່ໃຈວ່າສົ່ງອອກຫຍັງ.',
      empty: 'ບໍ່ມີແຖວທີ່ກົງກັບຕົວກັ່ນຕອງນີ້. ແຜ່ນງານຍັງຖືກຂຽນ ພ້ອມຫົວຖັນເທົ່ານັ້ນ.',
    },
    summary: {
      rows_one: '{{count}} ແຖວ',
      rows_other: '{{count}} ແຖວ',
      across_one: 'ໃນ {{count}} ແຜ່ນງານ',
      across_other: 'ໃນ {{count}} ແຜ່ນງານ',
      heavy: 'ນີ້ແມ່ນການສົ່ງອອກຂະໜາດໃຫຍ່ — ອາດໃຊ້ເວລາສ້າງສອງສາມວິນາທີ.',
      writing: 'ກຳລັງຂຽນ {{sheet}} — {{index}} ຈາກ {{total}}',
      noReimport:
        '{{sheets}} ມີແຖວຫຼາຍເກີນທີ່ຈະອັບໂຫຼດກັບຄືນ — ການນຳເຂົ້າອ່ານໄດ້ {{max}} ແຖວຕໍ່ຊີດ. ຫຍໍ້ຕົວກັ່ນຕອງລົງຖ້າຕ້ອງການນຳເຂົ້າຄືນ.',
      nothing: 'ຍັງບໍ່ໄດ້ເລືອກ',
      export: 'ສົ່ງອອກໄຟລ໌',
      exporting: 'ກຳລັງສ້າງ…',
      reset: 'ລ້າງຕົວກັ່ນຕອງ',
      activeFilters_one: '{{count}} ຕົວກັ່ນຕອງ',
      activeFilters_other: '{{count}} ຕົວກັ່ນຕອງ',
    },
    fields: {
      role: 'ບົດບາດ',
      status: 'ສະຖານະ',
      branch: 'ສາຂາ',
      owner: 'ເຈົ້າຂອງ',
      mfa: 'ການຢືນຢັນສອງຊັ້ນ',
    },
    values: {
      owner: 'ເຈົ້າຂອງ',
      member: 'ສະມາຊິກ',
      mfaOn: 'ເປີດ',
      mfaOff: 'ປິດ',
    },
  },
}
