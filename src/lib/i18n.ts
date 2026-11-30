// UI dictionary (English / Bangla). Values stored in the DB stay English; `opt()` translates them for display.
export type Lang = "en" | "bn";

export const en = {
  hotline: "Hotline", hours: "Sat to Thu, 10am to 8pm", trustBar: "Every profile is interviewed · Contact details never public",
  brand: "ARGG Marriage Media", tagline: "Trusted marriage media",
  navHome: "Home", navSearch: "Search", navPackages: "Packages", navAbout: "About Us", navContact: "Contact",
  login: "Login", logout: "Logout", registerFree: "Register Free", myProfile: "My Profile", adminPanel: "Admin Panel",
  preview: "Preview site: profiles shown are sample data while we onboard real members.",
  heroKicker: "Trusted Bangladeshi Marriage Media", heroTitle: "Find your life partner, verified by people",
  heroText: "{n} verified profiles across {d} districts. Every bride and groom is interviewed by our staff. Register free today.",
  browse: "Browse Profiles",
  statVerified: "Verified profiles", statBrides: "Brides", statGrooms: "Grooms", statDistricts: "Districts",
  recent: "Recent Profiles", recentSub: "Newly verified brides and grooms", brides: "Brides", grooms: "Grooms", viewAll: "View all →",
  howTitle: "How It Works", howSub: "Get started in four easy steps",
  how1t: "Create your profile", how1d: "Register free and fill in your details and partner expectations.",
  how2t: "Interview", how2d: "A short interview by phone, video or at our office verifies your profile.",
  how3t: "Search your partner", how3d: "Search by age, religion, district, profession and more.",
  how4t: "Start communication", how4d: "Our office connects both families once both sides agree.",
  packagesTitle: "Membership Packages", seeAllPackages: "See all packages →", free: "Free", days: "days", duration: "Duration",
  aboutTitle: "About ARGG Marriage Media",
  aboutShort: "ARGG Marriage Media helps Bangladeshi families at home and abroad find suitable brides and grooms with dignity and privacy. Every profile is interviewed by our staff, contact details are never public, and photos are only visible to signed-in members.",
  readMore: "Read more about us →",
  // search
  lookingFor: "Looking for", bride: "Bride", groom: "Groom", brideOrGroom: "Bride or Groom", both: "Both", any: "Any",
  age: "Age", ageRange: "Age range", from: "From", to: "To", height: "Height", heightRange: "Height range", min: "Min", max: "Max",
  religion: "Religion", marital: "Marital status", district: "District", livingIn: "Living in", country: "Country",
  profession: "Profession", education: "Education", keyword: "Profile ID or keyword", sortBy: "Sort by", sortDefault: "Default",
  sortNew: "Newest first", sortAgeAsc: "Age: young to old", sortAgeDesc: "Age: old to young", sortPopular: "Most viewed",
  search: "Search", reset: "Reset", searchPartner: "Search Partner", profiles: "Profiles",
  results: "{n} results · page {p} of {t}", noResults: "No profiles match your search. Try widening the age range or removing a filter.",
  prev: "‹ Prev", next: "Next ›",
  // card + profile
  yrs: "yrs", verified: "✓ Verified", featured: "★ Featured", viewProfile: "View Full Profile →", id: "ID",
  backToSearch: "← Back to search", interviewVerified: "✓ Interview verified", loginToSeePhotos: "to see photos.",
  basicInfo: "Basic Information", location: "Location", eduCareer: "Education & Career", family: "Family",
  profileId: "Profile ID", ageYears: "{n} years", createdBy: "Profile created by", homeDistrict: "Home district",
  familyType: "Family type", fatherOcc: "Father's occupation", siblings: "Siblings", about: "About", expectation: "Partner Expectation",
  contactPrivate: "Contact details are private. ARGG Marriage Media releases them only after both families agree.",
  interested: "Interested in this profile?", interestedSub: "Leave your number. Our office will contact you and arrange communication with the family if both sides agree.",
  requestContact: "Request contact", sendMessage: "Send message", yourName: "Your name", phonePh: "Phone (01XXXXXXXXX)", emailOpt: "Email (optional)", yourMessage: "Your message",
  // contact
  contactTitle: "Contact Us", contactSub: "Call us, visit our office, or leave a message and we will call you back.",
  office: "Office", officeAddr: "ARGG Marriage Media, Dhaka, Bangladesh", email: "Email", hoursLabel: "Hours", sendUs: "Send us a message",
  // packages page
  pkSub: "Choose the service that suits your family. Pay at our office, by bKash or by card.", pkBd: "For members in Bangladesh", pkAbroad: "For members living abroad (NRB)", choose: "Choose",
  // auth
  memberLogin: "Member Login", withPassword: "Email or phone + password", withOtp: "Phone + SMS code",
  emailOrPhone: "Email or phone", password: "Password", phone: "Mobile number", sendCode: "Send code", code: "6-digit code",
  verifyLogin: "Verify & login", forgot: "Forgot password?", newHere: "New here?", registerLink: "Register free",
  resetTitle: "Reset password", resetSub: "We will send a code to the mobile number on your account.", newPassword: "New password (min 8)", resetBtn: "Reset password",
  codeSent: "Code sent. It is valid for 10 minutes.",
  registerTitle: "Register Free", registerSub: "Create a bride or groom profile. After registration our staff will call you to arrange a short interview. Already registered?",
  // footer
  footerAbout: "A trusted marriage media for Bangladeshi families at home and abroad. Every bride and groom is interviewed by our staff before their profile goes live.",
  quickLinks: "Quick links", searchBride: "Search Bride", searchGroom: "Search Groom", rights: "All rights reserved",
  // seo pages
  mmIn: "Marriage media in {d}", mmInSub: "Verified brides and grooms from {d}. Every profile is interviewed by ARGG Marriage Media.",
  mmBrowse: "Browse by district",
};

export type Dict = typeof en;

export const bn: Dict = {
  hotline: "হটলাইন", hours: "শনি থেকে বৃহস্পতি, সকাল ১০টা থেকে রাত ৮টা", trustBar: "প্রতিটি প্রোফাইল সাক্ষাৎকারের মাধ্যমে যাচাইকৃত · যোগাযোগের তথ্য কখনো প্রকাশ্য নয়",
  brand: "এআরজিজি ম্যারেজ মিডিয়া", tagline: "বিশ্বস্ত বিবাহ মিডিয়া",
  navHome: "হোম", navSearch: "খুঁজুন", navPackages: "প্যাকেজ", navAbout: "আমাদের সম্পর্কে", navContact: "যোগাযোগ",
  login: "লগইন", logout: "লগআউট", registerFree: "ফ্রি রেজিস্টার", myProfile: "আমার প্রোফাইল", adminPanel: "অ্যাডমিন প্যানেল",
  preview: "প্রিভিউ সাইট: আসল সদস্য যুক্ত না হওয়া পর্যন্ত দেখানো প্রোফাইলগুলো নমুনা তথ্য।",
  heroKicker: "বিশ্বস্ত বাংলাদেশি ম্যারেজ মিডিয়া", heroTitle: "মানুষের যাচাইয়ে খুঁজে নিন আপনার জীবনসঙ্গী",
  heroText: "{d}টি জেলায় {n}টি যাচাইকৃত প্রোফাইল। প্রতিটি পাত্র-পাত্রীর সাক্ষাৎকার আমাদের স্টাফ নেন। আজই ফ্রি রেজিস্টার করুন।",
  browse: "প্রোফাইল দেখুন",
  statVerified: "যাচাইকৃত প্রোফাইল", statBrides: "পাত্রী", statGrooms: "পাত্র", statDistricts: "জেলা",
  recent: "সাম্প্রতিক প্রোফাইল", recentSub: "নতুন যাচাইকৃত পাত্র-পাত্রী", brides: "পাত্রী", grooms: "পাত্র", viewAll: "সব দেখুন →",
  howTitle: "যেভাবে কাজ করে", howSub: "চারটি সহজ ধাপে শুরু করুন",
  how1t: "প্রোফাইল তৈরি করুন", how1d: "ফ্রি রেজিস্টার করে আপনার তথ্য ও প্রত্যাশা লিখুন।",
  how2t: "সাক্ষাৎকার", how2d: "ফোন, ভিডিও বা অফিসে একটি ছোট সাক্ষাৎকারে প্রোফাইল যাচাই হয়।",
  how3t: "সঙ্গী খুঁজুন", how3d: "বয়স, ধর্ম, জেলা, পেশা ও আরও অনেক কিছু দিয়ে খুঁজুন।",
  how4t: "যোগাযোগ শুরু", how4d: "উভয় পক্ষ রাজি হলে আমাদের অফিস দুই পরিবারকে যুক্ত করে।",
  packagesTitle: "মেম্বারশিপ প্যাকেজ", seeAllPackages: "সব প্যাকেজ দেখুন →", free: "ফ্রি", days: "দিন", duration: "মেয়াদ",
  aboutTitle: "এআরজিজি ম্যারেজ মিডিয়া সম্পর্কে",
  aboutShort: "এআরজিজি ম্যারেজ মিডিয়া দেশ ও প্রবাসের বাংলাদেশি পরিবারকে মর্যাদা ও গোপনীয়তার সাথে উপযুক্ত পাত্র-পাত্রী খুঁজে দেয়। প্রতিটি প্রোফাইলের সাক্ষাৎকার নেওয়া হয়, যোগাযোগের তথ্য কখনো প্রকাশ্য নয়, আর ছবি শুধু লগইন করা সদস্যরা দেখতে পান।",
  readMore: "আরও পড়ুন →",
  lookingFor: "খুঁজছেন", bride: "পাত্রী", groom: "পাত্র", brideOrGroom: "পাত্র বা পাত্রী", both: "উভয়", any: "যেকোনো",
  age: "বয়স", ageRange: "বয়সসীমা", from: "থেকে", to: "পর্যন্ত", height: "উচ্চতা", heightRange: "উচ্চতা", min: "সর্বনিম্ন", max: "সর্বোচ্চ",
  religion: "ধর্ম", marital: "বৈবাহিক অবস্থা", district: "জেলা", livingIn: "বর্তমান দেশ", country: "দেশ",
  profession: "পেশা", education: "শিক্ষা", keyword: "প্রোফাইল আইডি বা শব্দ", sortBy: "সাজান", sortDefault: "ডিফল্ট",
  sortNew: "নতুন আগে", sortAgeAsc: "বয়স: কম থেকে বেশি", sortAgeDesc: "বয়স: বেশি থেকে কম", sortPopular: "বেশি দেখা",
  search: "খুঁজুন", reset: "রিসেট", searchPartner: "সঙ্গী খুঁজুন", profiles: "প্রোফাইল",
  results: "{n}টি ফলাফল · পৃষ্ঠা {p}/{t}", noResults: "কোনো প্রোফাইল পাওয়া যায়নি। বয়সসীমা বাড়িয়ে বা ফিল্টার কমিয়ে চেষ্টা করুন।",
  prev: "‹ আগে", next: "পরে ›",
  yrs: "বছর", verified: "✓ যাচাইকৃত", featured: "★ বিশেষ", viewProfile: "সম্পূর্ণ প্রোফাইল দেখুন →", id: "আইডি",
  backToSearch: "← খোঁজে ফিরুন", interviewVerified: "✓ সাক্ষাৎকারে যাচাইকৃত", loginToSeePhotos: "করে ছবি দেখুন।",
  basicInfo: "মৌলিক তথ্য", location: "অবস্থান", eduCareer: "শিক্ষা ও পেশা", family: "পরিবার",
  profileId: "প্রোফাইল আইডি", ageYears: "{n} বছর", createdBy: "প্রোফাইল তৈরি করেছেন", homeDistrict: "নিজ জেলা",
  familyType: "পরিবারের ধরন", fatherOcc: "পিতার পেশা", siblings: "ভাই-বোন", about: "নিজের সম্পর্কে", expectation: "সঙ্গীর প্রত্যাশা",
  contactPrivate: "যোগাযোগের তথ্য গোপন। উভয় পরিবার রাজি হলেই এআরজিজি ম্যারেজ মিডিয়া তা প্রদান করে।",
  interested: "এই প্রোফাইলে আগ্রহী?", interestedSub: "আপনার নম্বর দিন। আমাদের অফিস যোগাযোগ করবে এবং উভয় পক্ষ রাজি হলে পরিবারের সাথে যোগাযোগ করিয়ে দেবে।",
  requestContact: "যোগাযোগের অনুরোধ", sendMessage: "বার্তা পাঠান", yourName: "আপনার নাম", phonePh: "ফোন (01XXXXXXXXX)", emailOpt: "ইমেইল (ঐচ্ছিক)", yourMessage: "আপনার বার্তা",
  contactTitle: "যোগাযোগ", contactSub: "ফোন করুন, অফিসে আসুন, অথবা বার্তা দিন, আমরা ফোন করব।",
  office: "অফিস", officeAddr: "এআরজিজি ম্যারেজ মিডিয়া, ঢাকা, বাংলাদেশ", email: "ইমেইল", hoursLabel: "সময়", sendUs: "আমাদের বার্তা পাঠান",
  pkSub: "আপনার পরিবারের জন্য উপযুক্ত সেবা বেছে নিন। অফিসে, বিকাশে বা কার্ডে পেমেন্ট করুন।", pkBd: "বাংলাদেশে বসবাসকারীদের জন্য", pkAbroad: "প্রবাসীদের জন্য (NRB)", choose: "বেছে নিন",
  memberLogin: "সদস্য লগইন", withPassword: "ইমেইল বা ফোন + পাসওয়ার্ড", withOtp: "ফোন + এসএমএস কোড",
  emailOrPhone: "ইমেইল বা ফোন", password: "পাসওয়ার্ড", phone: "মোবাইল নম্বর", sendCode: "কোড পাঠান", code: "৬ অঙ্কের কোড",
  verifyLogin: "যাচাই করে লগইন", forgot: "পাসওয়ার্ড ভুলে গেছেন?", newHere: "নতুন?", registerLink: "ফ্রি রেজিস্টার করুন",
  resetTitle: "পাসওয়ার্ড রিসেট", resetSub: "আপনার অ্যাকাউন্টের মোবাইল নম্বরে একটি কোড পাঠানো হবে।", newPassword: "নতুন পাসওয়ার্ড (কমপক্ষে ৮)", resetBtn: "পাসওয়ার্ড রিসেট",
  codeSent: "কোড পাঠানো হয়েছে। ১০ মিনিট পর্যন্ত বৈধ।",
  registerTitle: "ফ্রি রেজিস্টার", registerSub: "পাত্র বা পাত্রীর প্রোফাইল তৈরি করুন। রেজিস্ট্রেশনের পর আমাদের স্টাফ একটি ছোট সাক্ষাৎকারের জন্য ফোন করবেন। আগে রেজিস্টার করেছেন?",
  footerAbout: "দেশ ও প্রবাসের বাংলাদেশি পরিবারের জন্য একটি বিশ্বস্ত ম্যারেজ মিডিয়া। প্রোফাইল প্রকাশের আগে প্রতিটি পাত্র-পাত্রীর সাক্ষাৎকার নেওয়া হয়।",
  quickLinks: "দ্রুত লিংক", searchBride: "পাত্রী খুঁজুন", searchGroom: "পাত্র খুঁজুন", rights: "সর্বস্বত্ব সংরক্ষিত",
  mmIn: "{d} জেলার ম্যারেজ মিডিয়া", mmInSub: "{d} জেলার যাচাইকৃত পাত্র-পাত্রী। প্রতিটি প্রোফাইলের সাক্ষাৎকার নিয়েছে এআরজিজি ম্যারেজ মিডিয়া।",
  mmBrowse: "জেলা অনুযায়ী দেখুন",
};

const OPT_BN: Record<string, string> = {
  Muslim: "মুসলিম", Hindu: "হিন্দু", Christian: "খ্রিস্টান", Buddhist: "বৌদ্ধ", Other: "অন্যান্য",
  "Never Married": "অবিবাহিত", Divorced: "ডিভোর্সড", Widowed: "বিধবা/বিপত্নীক", Separated: "আলাদা থাকেন",
  SSC: "এসএসসি", HSC: "এইচএসসি", Diploma: "ডিপ্লোমা", Bachelor: "স্নাতক", Masters: "স্নাতকোত্তর", MBBS: "এমবিবিএস", PhD: "পিএইচডি",
  Student: "ছাত্র/ছাত্রী", Doctor: "ডাক্তার", Engineer: "ইঞ্জিনিয়ার", Teacher: "শিক্ষক", Banker: "ব্যাংকার", Business: "ব্যবসা",
  "Private Job": "বেসরকারি চাকরি", "Government Job": "সরকারি চাকরি", Lawyer: "আইনজীবী", "Army/Police": "সেনা/পুলিশ",
  "IT Professional": "আইটি পেশাজীবী", Nurse: "নার্স", Freelancer: "ফ্রিল্যান্সার", Expatriate: "প্রবাসী", Homemaker: "গৃহিণী",
  Nuclear: "একক", Joint: "যৌথ", Bangladesh: "বাংলাদেশ", USA: "যুক্তরাষ্ট্র", UK: "যুক্তরাজ্য", Canada: "কানাডা", Australia: "অস্ট্রেলিয়া",
  "Saudi Arabia": "সৌদি আরব", UAE: "আরব আমিরাত", Malaysia: "মালয়েশিয়া", Italy: "ইতালি", Japan: "জাপান",
  self: "নিজে", father: "বাবা", mother: "মা", brother: "ভাই", sister: "বোন", relative: "আত্মীয়",
  Bagerhat: "বাগেরহাট", Bandarban: "বান্দরবান", Barguna: "বরগুনা", Barishal: "বরিশাল", Bhola: "ভোলা", Bogura: "বগুড়া", Brahmanbaria: "ব্রাহ্মণবাড়িয়া",
  Chandpur: "চাঁদপুর", Chapainawabganj: "চাঁপাইনবাবগঞ্জ", Chattogram: "চট্টগ্রাম", Chuadanga: "চুয়াডাঙ্গা", "Cox's Bazar": "কক্সবাজার", Cumilla: "কুমিল্লা",
  Dhaka: "ঢাকা", Dinajpur: "দিনাজপুর", Faridpur: "ফরিদপুর", Feni: "ফেনী", Gaibandha: "গাইবান্ধা", Gazipur: "গাজীপুর", Gopalganj: "গোপালগঞ্জ",
  Habiganj: "হবিগঞ্জ", Jamalpur: "জামালপুর", Jashore: "যশোর", Jhalokati: "ঝালকাঠি", Jhenaidah: "ঝিনাইদহ", Joypurhat: "জয়পুরহাট",
  Khagrachhari: "খাগড়াছড়ি", Khulna: "খুলনা", Kishoreganj: "কিশোরগঞ্জ", Kurigram: "কুড়িগ্রাম", Kushtia: "কুষ্টিয়া", Lakshmipur: "লক্ষ্মীপুর",
  Lalmonirhat: "লালমনিরহাট", Madaripur: "মাদারীপুর", Magura: "মাগুরা", Manikganj: "মানিকগঞ্জ", Meherpur: "মেহেরপুর", Moulvibazar: "মৌলভীবাজার",
  Munshiganj: "মুন্সীগঞ্জ", Mymensingh: "ময়মনসিংহ", Naogaon: "নওগাঁ", Narail: "নড়াইল", Narayanganj: "নারায়ণগঞ্জ", Narsingdi: "নরসিংদী",
  Natore: "নাটোর", Netrokona: "নেত্রকোনা", Nilphamari: "নীলফামারী", Noakhali: "নোয়াখালী", Pabna: "পাবনা", Panchagarh: "পঞ্চগড়",
  Patuakhali: "পটুয়াখালী", Pirojpur: "পিরোজপুর", Rajbari: "রাজবাড়ী", Rajshahi: "রাজশাহী", Rangamati: "রাঙ্গামাটি", Rangpur: "রংপুর",
  Satkhira: "সাতক্ষীরা", Shariatpur: "শরীয়তপুর", Sherpur: "শেরপুর", Sirajganj: "সিরাজগঞ্জ", Sunamganj: "সুনামগঞ্জ", Sylhet: "সিলেট",
  Tangail: "টাঙ্গাইল", Thakurgaon: "ঠাকুরগাঁও",
};

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

export function makeT(lang: Lang) {
  const d = lang === "bn" ? bn : en;
  const num = (v: string | number) => (lang === "bn" ? String(v).replace(/\d/g, (x) => BN_DIGITS[+x]) : String(v));
  const t = (k: keyof Dict, vars?: Record<string, string | number>) =>
    d[k].replace(/\{(\w+)\}/g, (_, n) => (vars?.[n] != null ? num(vars[n]) : ""));
  const opt = (v: string | null | undefined) => (v == null ? "-" : lang === "bn" ? OPT_BN[v] ?? v : v);
  return { lang, d, t, opt, num };
}
