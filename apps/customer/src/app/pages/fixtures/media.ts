import { MAX_MEDIA_ATTACHMENTS, MAX_REPORT_MEDIA_BYTES, REPORT_MEDIA_TYPES } from '@animal-helper/contracts'
import type { MediaView } from '../../contracts/forms'
import { processingFixture } from './processing'
export type { MediaView } from '../../contracts/forms'
const maxMediaMiB = MAX_REPORT_MEDIA_BYTES / (1024 * 1024)
export const mediaFixture: MediaView = {
  screen: 'W04',
  locale: 'sk',
  layout: { showMenu: false },
  backTarget: 'W03',
  manualTarget: 'W06',
  resultTarget: 'W09',
  processing: processingFixture,
  allowedActions: ['back', 'pick', 'remove', 'confirm', 'manual'],
  limits: {
    bytes: MAX_REPORT_MEDIA_BYTES,
    mimeTypes: [...REPORT_MEDIA_TYPES]
  },
  props: {
    back: 'Späť',
    step: 'Krok 2 z 4',
    progress: 50,
    title: 'Pridajte fotografiu alebo video',
    description: 'Fotografia alebo video pomôžu určiť druh zvieraťa a potrebné kroky.',
    prompt: 'Nahrajte fotku, video alebo odfoťte zviera.',
    limit: `Môžete pridať najviac ${MAX_MEDIA_ATTACHMENTS} súborov s celkovou veľkosťou do ${maxMediaMiB} MB.`,
    gallery: 'Pridať fotografiu alebo video',
    camera: 'Otvoriť fotoaparát',
    add: 'Pridať',
    remove: 'Odstrániť súbor',
    removed: 'Súbor bol odstránený',
    removedMany: 'Počet odstránených súborov: {count}',
    removedDescription: 'Odstránené súbory môžete ešte vrátiť späť.',
    invalidTitle: 'Súbor sa nepodarilo pridať',
    tooLargeTitle: 'Súbor je príliš veľký',
    tooLarge: `Maximálna veľkosť fotografie alebo videa je ${maxMediaMiB} MB. Vyberte menší súbor.`,
    undo: 'Vrátiť späť',
    undoAll: 'Vrátiť všetky',
    undoTime: 'Čas na obnovenie',
    dismiss: 'Zavrieť oznámenie',
    confirm: 'Potvrdiť',
    manual: 'Nemám fotografiu',
    suggestAnimal: 'Rozpoznať zviera pomocou AI',
    photoSuggestionNotice:
      'Na rozpoznanie odošleme zmenšenú kópiu prvej fotografie cez Vercel AI Gateway modelu od OpenAI. Použite záber samotného zvieraťa.',
    suggestedAnimal: 'Navrhovaný druh zvieraťa',
    confirmAnimal: 'Potvrdiť zviera',
    chooseAnimalManually: 'Vybrať zviera ručne',
    preview: 'Lokálna ukážka: súbory sa nikam neodosielajú a AI rozpoznávanie zatiaľ nie je zapojené.',
    confirmed: 'Súbory sú pripravené iba v tejto ukážke. AI spracovanie a ďalší krok ešte nie sú zapojené.',
    invalid: `Vyberte fotografiu (JPEG, PNG, WebP) alebo video (MP4, WebM, MOV) do ${maxMediaMiB} MB.`,
    unsupportedPreview: 'Náhľad tohto súboru sa nepodarilo zobraziť.'
  }
}
