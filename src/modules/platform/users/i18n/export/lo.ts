import type { UsersExportI18nBundle } from './en'

export const lo: UsersExportI18nBundle = {
  users: {
    export: {
      stepFilters: 'ຕົວກອງ',
      stepResult: 'ຜົນລັບ',
      title: 'ສົ່ງອອກຂໍ້ມູນຜູ້ໃຊ້',
      description:
        'ເລືອກສິ່ງທີ່ທ່ານຕ້ອງການ ແລະ ດາວໂຫລດເປັນ Excel ໜຶ່ງໄຟລ໌ — ມີຊີດສຳລັບສະມາຊິກທີມ.',
      summary: {
        activeFilters_one: '{{count}} ຕົວກອງ',
        activeFilters_other: '{{count}} ຕົວກອງ',
      },
      entities: {
        Users: 'ຜູ້ໃຊ້',
      },
      dates: {
        targetCreated: 'ວັນທີສ້າງ',
        targetUpdated: 'ອັບເດດລ່າສຸດ',
      },
      provenance: {
        heading: 'ສົ່ງອອກ {{at}} ຈາກ NAFRI.',
        dateRange: 'ຊ່ວງວັນທີ ({{target}}): {{from}} ຫາ {{to}}',
        dateOpenStart: 'ຊ່ວງວັນທີ ({{target}}): ຮອດ {{to}}',
        dateOpenEnd: 'ຊ່ວງວັນທີ ({{target}}): ຈາກ {{from}}',
        noDateRange: 'ຊ່ວງວັນທີ: ບໍ່ມີ',
        sheetLine: '{{sheet}}: {{matched}} ຈາກ {{total}} ແຖວ{{filters}}',
        withFilters: ' — ນຳໃຊ້ {{count}} ຕົວກອງ',
      },
      toast: {
        done: 'ດາວໂຫລດເວີກບຸກແລ້ວ.',
        failed: 'ບໍ່ສາມາດສ້າງເວີກບຸກໄດ້.',
      },
      result: {
        title: 'ສົ່ງອອກສຳເລັດ',
        description: '{{rows}} ແຖວ ໃນ {{sheets}} ຊີດ.',
        exportAgain: 'ສົ່ງອອກອີກຄັ້ງ',
        done: 'ແລ້ວໆ',
      },
    },
  },
}
