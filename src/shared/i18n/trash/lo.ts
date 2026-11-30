import type { TrashI18nBundle } from './en'

export const lo: TrashI18nBundle = {
  trash: {
    title: 'ຖັງຂີ້ເຫຍື້ອ',
    pageTitle: '{{resource}} ໃນຖັງຂີ້ເຫຍື້ອ',
    description: '{{resource}} ທີ່ລຶບແລ້ວຈະຢູ່ບ່ອນນີ້ {{days}} ວັນ. ກູ້ຄືນອັນທີ່ຍັງຕ້ອງການໄດ້.',
    backToList: 'ກັບໄປ {{resource}}',
    open: 'ຖັງຂີ້ເຫຍື້ອ',
    empty: {
      title: 'ບໍ່ມີຫຍັງໃນຖັງຂີ້ເຫຍື້ອ',
      description: 'ລາຍການທີ່ລຶບຈະມາຢູ່ບ່ອນນີ້ ເພື່ອບໍ່ໃຫ້ຄວາມຜິດພາດເປັນເລື່ອງຖາວອນ. ຍັງບໍ່ມີການລຶບ.',
      searchTitle: 'ບໍ່ພົບຜົນລັບ',
      searchDescription: 'ບໍ່ມີລາຍການໃນຖັງຂີ້ເຫຍື້ອທີ່ກົງກັບ “{{query}}”.',
    },
    columns: {
      name: 'ຊື່',
      details: 'ລາຍລະອຽດ',
      deletedAt: 'ລຶບເມື່ອ',
      deletedBy: 'ລຶບໂດຍ',
      autoDelete: 'ລຶບອັດຕະໂນມັດ',
    },
    autoDelete: {
      inDays_one: 'ໃນອີກ {{count}} ວັນ',
      inDays_other: 'ໃນອີກ {{count}} ວັນ',
      today: 'ມື້ນີ້',
      overdue: 'ໄດ້ທຸກເມື່ອ',
    },
    /**
     * Resource names, owned HERE rather than in each module's bundle.
     *
     * The Trash surfaces need a singular ("Product deleted") and a plural ("Products in the
     * trash") for every resource. Sourcing those from the module bundles would mean one new
     * key per module × locale, each free to drift; one map keeps the Trash copy reading
     * consistently no matter which module you reached it from.
     */
    resources: {
      currencies: { one: 'ສະກຸນເງິນ', other: 'ສະກຸນເງິນ' },
      branches: { one: 'ສາຂາ', other: 'ສາຂາ' },
      roles: { one: 'ບົດບາດ', other: 'ບົດບາດ' },
    },
    unknownActor: 'ບໍ່ຮູ້',
    search: 'ຄົ້ນຫາໃນຖັງຂີ້ເຫຍື້ອ',
    actions: {
      restore: 'ກູ້ຄືນ',
      restoreSelected_one: 'ກູ້ຄືນ {{count}} ລາຍການ',
      restoreSelected_other: 'ກູ້ຄືນ {{count}} ລາຍການ',
      deleteForever: 'ລຶບຖາວອນ',
      deleteSelected_one: 'ລຶບ {{count}} ລາຍການຖາວອນ',
      deleteSelected_other: 'ລຶບ {{count}} ລາຍການຖາວອນ',
    },
    restore: {
      success_one: 'ກູ້ຄືນ {{count}} ລາຍການແລ້ວ',
      success_other: 'ກູ້ຄືນ {{count}} ລາຍການແລ້ວ',
      none: 'ບໍ່ໄດ້ກູ້ຄືນຫຍັງ',
      failed: 'ກູ້ຄືນບໍ່ໄດ້',
      conflictTitle_one: '{{count}} ລາຍການກູ້ຄືນບໍ່ໄດ້',
      conflictTitle_other: '{{count}} ລາຍການກູ້ຄືນບໍ່ໄດ້',
      conflictDetail:
        '“{{label}}” ໃຊ້ {{field}} ດຽວກັນກັບ “{{liveLabel}}” ທີ່ຍັງໃຊ້ຢູ່. ປ່ຽນຊື່ອັນໜຶ່ງ ແລ້ວລອງໃໝ່.',
    },
    purge: {
      title_one: 'ລຶບ {{count}} ລາຍການຖາວອນບໍ?',
      title_other: 'ລຶບ {{count}} ລາຍການຖາວອນບໍ?',
      description: 'ຍົກເລີກບໍ່ໄດ້. ຂໍ້ມູນ ແລະ ຮູບພາບທີ່ຕິດຢູ່ຈະຖືກລຶບຖາວອນ.',
      confirmLabel: 'ພິມ {{word}} ເພື່ອຢືນຢັນ',
      confirmWord: 'DELETE',
      submit: 'ລຶບຖາວອນ',
      submitting: 'ກຳລັງລຶບ…',
      cancel: 'ຍົກເລີກ',
      success_one: 'ລຶບ {{count}} ລາຍການຖາວອນແລ້ວ',
      success_other: 'ລຶບ {{count}} ລາຍການຖາວອນແລ້ວ',
      failed: 'ລຶບບໍ່ໄດ້',
    },
    center: {
      title: 'ຖັງຂີ້ເຫຍື້ອ',
      description: 'ທຸກລາຍການທີ່ລຶບໃນລະບົບ. ລາຍການຈະຢູ່ບ່ອນນີ້ {{days}} ວັນ.',
      resourceNav: 'ປະເພດລາຍການທີ່ລຶບ',
    },
    bulkConfirm: {
      description: 'ລາຍການເຫຼົ່ານີ້ຈະຍ້າຍໄປຖັງຂີ້ເຫຍື້ອ ເຊິ່ງທ່ານກູ້ຄືນໄດ້.',
    },
    undo: {
      action: 'ຍົກເລີກ',
      deleted: 'ລຶບ{{resource}}ແລ້ວ',
      restored: 'ກູ້ຄືນ{{resource}}ແລ້ວ',
      deleteFailed: 'ລຶບ{{resource}}ນີ້ບໍ່ໄດ້',
      restoreFailed: 'ກູ້ຄືນ{{resource}}ນີ້ບໍ່ໄດ້',
      bulkDeleted_one: 'ລຶບ {{count}} {{resource}} ແລ້ວ',
      bulkDeleted_other: 'ລຶບ {{count}} {{resource}} ແລ້ວ',
      bulkRestored_one: 'ກູ້ຄືນ {{count}} {{resource}} ແລ້ວ',
      bulkRestored_other: 'ກູ້ຄືນ {{count}} {{resource}} ແລ້ວ',
      bulkPartial: 'ລຶບ {{count}} {{resource}} ແລ້ວ · {{failed}} ລຶບບໍ່ໄດ້',
      bulkFailed: 'ລຶບ{{resource}}ທີ່ເລືອກບໍ່ໄດ້',
      hint: 'ກົດ ⌘Z ເພື່ອຍົກເລີກ',
    },
  },
}
