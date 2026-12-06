// One entry per medicine, strength and dosage form offered by the simulated hospital.
export const MEDICINES = [
  {
    id: 'alendronate-70-tablet', name: 'Alendronate', thai: 'อะเลนโดรเนต', category: 'tablet',
    form: 'ยาเม็ด', strength: '70 mg', aliases: ["A-DRONATE 70"],
    source: 'https://ndi.fda.moph.go.th/drug_detail/index/?rcno=5500019&rctype=1C&register=MUMgMTkvNTUoTkcp'
  },
  {
    id: 'amlodipine-5-tablet', name: 'Amlodipine', thai: 'แอมโลดิพีน', category: 'tablet',
    form: 'ยาเม็ด', strength: '5 mg', aliases: ["Norvasc"],
    source: 'https://ndi.fda.moph.go.th/drug_detail/index/?rcno=6300012&rctype=1C&register=MUMgMTIvNjMoTik%3D'
  },
  {
    id: 'amoxicillin-500-capsule', name: 'Amoxicillin', thai: 'อะม็อกซิซิลลิน', category: 'capsule',
    form: 'ยาแคปซูล', strength: '500 mg', aliases: ["Amoxycillin","อะมอกซิซิลลิน","อะม็อกซีซิลลิน"],
    source: 'https://ndi.fda.moph.go.th/drug_detail/index/?rcno=4100110&rctype=1A&register=MUEgMTEwLzQx'
  },
  {
    id: 'amoxicillin-250-suspension', name: 'Amoxicillin', thai: 'อะม็อกซิซิลลิน', category: 'liquid',
    form: 'ยาผงสำหรับผสมเป็นยาน้ำแขวนตะกอน', strength: '250 mg/5 mL', aliases: ["S-Mox Forte","Amoxycillin","อะมอกซิซิลลิน","อะม็อกซีซิลลิน"],
    source: 'https://ndi.fda.moph.go.th/drug_detail/index/?rcno=6200154&rctype=1A&register=MUEgMTU0LzYy'
  },
  {
    id: 'apixaban-5-tablet', name: 'Apixaban', thai: 'อะพิซาแบน', category: 'tablet',
    form: 'ยาเม็ดเคลือบฟิล์ม', strength: '5 mg', aliases: ["Apixan","อะพิกซาแบน"],
    source: 'https://ndi.fda.moph.go.th/drug_detail/index/?rcno=6500016&rctype=1C&register=MUMgMTYvNjUoTkcp'
  },
  {
    id: 'cetirizine-10-tablet', name: 'Cetirizine', thai: 'เซทิริซีน', category: 'tablet',
    form: 'ยาเม็ดเคลือบฟิล์ม', strength: '10 mg', aliases: ["Cetrizin","เซทิริซิน","เซทิไรซีน","เซทริซิน"],
    source: 'https://ndi.fda.moph.go.th/drug_detail/index/?rcno=3800626&rctype=1A&register=MUEgNjI2LzM4'
  },
  {
    id: 'clarithromycin-500-tablet', name: 'Clarithromycin', thai: 'คลาริโทรไมซิน', category: 'tablet',
    form: 'ยาเม็ดชนิดออกฤทธิ์นาน', strength: '500 mg', aliases: ["Klacid MR"],
    source: 'https://ndi.fda.moph.go.th/drug_detail/index/?rcno=5900093&rctype=1C&register=MUMgOTMvNTkoTik%3D'
  },
  {
    id: 'dalteparin-5000-syringe', name: 'Dalteparin', thai: 'ดาลเทพาริน', category: 'injection',
    form: 'ยาฉีดในกระบอกฉีดยาสำเร็จรูป', strength: '5,000 IU/0.2 mL', aliases: ["Fragmin","ดาลทีพาริน"],
    source: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=23527b8b-9b28-4e6d-9751-33b143975ac7'
  },
  {
    id: 'ibuprofen-200-tablet', name: 'Ibuprofen', thai: 'ไอบูโพรเฟน', category: 'tablet',
    form: 'ยาเม็ดเคลือบฟิล์ม', strength: '200 mg', aliases: ["PIP-IBU","ไอบิวโพรเฟน"],
    source: 'https://ndi.fda.moph.go.th/drug_detail/index/?rcno=5700001&rctype=1A&register=MUEgMS81Nw%3D%3D'
  },
  {
    id: 'insulin-glargine-100-pen', name: 'Insulin glargine', thai: 'อินซูลินกลาร์จีน', category: 'injection',
    form: 'ยาฉีดชนิดปากกาสำเร็จรูป', strength: '100 units/mL', aliases: ["Lantus","อินซูลินกลาร์จิน"],
    source: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=d5e07a0c-7e14-4756-9152-9fea485d654a'
  },
  {
    id: 'metformin-500-tablet', name: 'Metformin', thai: 'เมตฟอร์มิน', category: 'tablet',
    form: 'ยาเม็ดเคลือบฟิล์ม', strength: '500 mg', aliases: ["Metformin hydrochloride"],
    source: 'https://ndi.fda.moph.go.th/drug_detail/index/?rcno=4000776&rctype=1A&register=MUEgNzc2LzQw'
  },
  {
    id: 'methotrexate-2-5-tablet', name: 'Methotrexate', thai: 'เมโทเทรกเซต', category: 'tablet',
    form: 'ยาเม็ด', strength: '2.5 mg', aliases: ["เมโธเทรกเซท"],
    source: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f177e6fa-c482-432d-8208-937468ab3f10'
  },
  {
    id: 'oxycodone-5-solution', name: 'Oxycodone', thai: 'ออกซิโคโดน', category: 'liquid',
    form: 'ยาน้ำใสชนิดรับประทาน', strength: '5 mg/5 mL', aliases: ["Oxycodone hydrochloride"],
    source: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=744f5d1c-7427-492c-8994-c8e817793e53'
  },
  {
    id: 'paracetamol-500-tablet', name: 'Paracetamol', thai: 'พาราเซตามอล', category: 'tablet',
    form: 'ยาเม็ด', strength: '500 mg', aliases: ["Acetaminophen","อะเซตามิโนเฟน","พารา","PARA-500"],
    source: 'https://ndi.fda.moph.go.th/drug_detail/index/?rcno=3200055&rctype=1A&register=MUEgNTUvMzI%3D'
  },
  {
    id: 'posaconazole-100-tablet', name: 'Posaconazole', thai: 'โพซาโคนาโซล', category: 'tablet',
    form: 'ยาเม็ดชนิดปลดปล่อยตัวยาช้า', strength: '100 mg', aliases: ["Noxafil"],
    source: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b073b082-7b57-4423-8c06-4fd4263d6f84'
  },
  {
    id: 'posaconazole-40-suspension', name: 'Posaconazole', thai: 'โพซาโคนาโซล', category: 'liquid',
    form: 'ยาน้ำแขวนตะกอนชนิดรับประทาน', strength: '40 mg/mL', aliases: ["Noxafil"],
    source: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b073b082-7b57-4423-8c06-4fd4263d6f84'
  },
  {
    id: 'rivastigmine-4-6-patch', name: 'Rivastigmine', thai: 'ริวาสติกมีน', category: 'patch',
    form: 'แผ่นแปะผิวหนัง', strength: '4.6 mg/24 h', aliases: ["ไรวาสติกมีน"],
    source: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=8b809739-8381-4cc1-ab4a-5b17ab902a3d'
  },
  {
    id: 'simvastatin-20-tablet', name: 'Simvastatin', thai: 'ซิมวาสแททิน', category: 'tablet',
    form: 'ยาเม็ด', strength: '20 mg', aliases: ["Zimmex"],
    source: 'https://ndi.fda.moph.go.th/drug_detail/index/?rcno=6400028&rctype=1A&register=MUEgMjgvNjQoTkcp'
  }
];
const byId = new Map(MEDICINES.map(medicine => [medicine.id, medicine]));
export const medicineById = id => byId.get(id);

export const FORM_LABELS = {
  tablet: 'ยาเม็ด', capsule: 'แคปซูล', liquid: 'ยาน้ำ', injection: 'ยาฉีด', patch: 'แผ่นแปะ'
};

function normalize(value) {
  return String(value).normalize('NFKC').toLowerCase().replace(/[๐-๙]/g, digit => '๐๑๒๓๔๕๖๗๘๙'.indexOf(digit))
    .replace(/มิลลิกรัม|มก\.?/g, 'mg').replace(/มิลลิลิตร|มล\.?/g, 'ml').replace(/[\s,/-]+/g, '');
}
export function findMedicines(query = '', category = '') {
  const words = String(query).trim().split(/\s+/).map(normalize).filter(Boolean);
  return MEDICINES.filter(medicine => {
    if (category && medicine.category !== category) return false;
    const fields = [medicine.name, medicine.thai, medicine.form, medicine.strength, FORM_LABELS[medicine.category], ...medicine.aliases].map(normalize);
    return words.every(word => fields.some(field => field.includes(word)));
  });
}
