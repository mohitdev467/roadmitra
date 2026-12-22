import { useMyMechanicProfileQuery } from '../api/mechanicApi';

/**
 * Many partners are more comfortable in Hindi, so the core job screens
 * are bilingual. Preference is saved on the mechanic profile.
 */
const STRINGS = {
  en: {
    online: 'Online',
    offline: 'Offline',
    goOnline: 'Go online to receive nearby jobs',
    newRequests: 'Nearby requests',
    noRequests: 'No requests nearby right now. We will ring you instantly when one comes in.',
    youRepair: 'You receive requests for',
    changeVehicles: 'Change vehicles',
    finishActive: 'Finish your active job to receive new requests',
    accept: 'ACCEPT JOB',
    details: 'Details',
    away: 'km away',
    visit: 'Visit fee',
    activeJob: 'Active job',
    continueJob: 'Continue job',
    navigate: 'Open navigation',
    reached: 'Reached the customer?',
    otpHint: 'Ask the customer for the 4 digit OTP shown in their app.',
    verify: 'Verify OTP',
    markDone: 'Mark work as completed',
    collectedCash: 'I collected cash',
    scheduled: 'Scheduled',
    emergency: 'Emergency',
    voiceNew: (km) => (km ? `New order received, ${km} kilometre away` : 'New order received'),
  },
  hi: {
    online: 'ऑनलाइन',
    offline: 'ऑफ़लाइन',
    goOnline: 'नज़दीकी काम पाने के लिए ऑनलाइन हो जाइए',
    newRequests: 'नज़दीकी ऑर्डर',
    noRequests: 'अभी पास में कोई ऑर्डर नहीं है। नया ऑर्डर आते ही आपको सूचना मिलेगी।',
    youRepair: 'आपको इन गाड़ियों के ऑर्डर मिलते हैं',
    changeVehicles: 'गाड़ियाँ बदलें',
    finishActive: 'नए ऑर्डर पाने के लिए अभी का काम पूरा करें',
    accept: 'ऑर्डर लें',
    details: 'विवरण',
    away: 'किमी दूर',
    visit: 'विज़िट चार्ज',
    activeJob: 'चालू काम',
    continueJob: 'काम जारी रखें',
    navigate: 'रास्ता देखें',
    reached: 'ग्राहक के पास पहुँच गए?',
    otpHint: 'ग्राहक के ऐप में दिखा 4 अंकों का OTP पूछें।',
    verify: 'OTP जाँचें',
    markDone: 'काम पूरा हुआ',
    collectedCash: 'नकद पैसे मिल गए',
    scheduled: 'शेड्यूल्ड',
    emergency: 'इमरजेंसी',
    voiceNew: (km) => (km ? `नया ऑर्डर आया है, ${km} किलोमीटर दूर` : 'नया ऑर्डर आया है'),
  },
};

export function useMechanicLang() {
  const { data: profile } = useMyMechanicProfileQuery();
  const lang = profile?.preferredLanguage === 'en' ? 'en' : 'hi';
  return { lang, t: STRINGS[lang] };
}

export const mechanicStrings = STRINGS;
