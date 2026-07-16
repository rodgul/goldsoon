import { db } from "./index";
import {
  departmentsTable,
  vendorsTable,
  employeesTable,
  patientsTable,
  vitalsTable,
  medicinesTable,
  prescriptionsTable,
  labReportsTable,
  surgeriesTable,
  inventoryTable,
  assetsTable,
  accountingTable,
  payrollTable,
  notificationsTable,
  settingsTable,
  activityLogTable,
} from "./schema";

async function seed() {
  console.log("🌱 Seeding database...");

  // ── 1. Settings ──────────────────────────────────────────────────────────
  console.log("  settings...");
  await db
    .insert(settingsTable)
    .values({
      hospitalName: "Nexus General Hospital",
      address: "14 Medical Drive, Springfield, IL 62701",
      phone: "+1-217-555-0100",
      email: "admin@nexushospital.org",
      timezone: "America/Chicago",
      currency: "USD",
      theme: "light",
      language: "en",
    })
    .onConflictDoNothing();

  // ── 2. Departments ────────────────────────────────────────────────────────
  console.log("  departments...");
  const depts = await db
    .insert(departmentsTable)
    .values([
      { name: "Emergency Medicine", description: "24/7 acute care and trauma" },
      { name: "Cardiology", description: "Heart and vascular disorders" },
      { name: "Neurology", description: "Brain, spine, and nervous system" },
      { name: "Orthopedics", description: "Musculoskeletal surgery and care" },
      { name: "Oncology", description: "Cancer diagnosis and treatment" },
      { name: "Pediatrics", description: "Medical care for infants and children" },
      { name: "Radiology", description: "Medical imaging and diagnostics" },
      { name: "Pharmacy", description: "Medication dispensing and management" },
      { name: "Laboratory", description: "Clinical pathology and diagnostics" },
      { name: "Administration", description: "Hospital operations and HR" },
    ])
    .returning();

  const deptMap = Object.fromEntries(depts.map((d) => [d.name, d.id]));

  // ── 3. Vendors ────────────────────────────────────────────────────────────
  console.log("  vendors...");
  const vendors = await db
    .insert(vendorsTable)
    .values([
      {
        company: "MedSupply Pro",
        contactPerson: "Rachel Kim",
        email: "rachel@medsupplypro.com",
        phone: "+1-312-555-0201",
        address: "500 Industrial Pkwy, Chicago, IL",
        products: "Surgical consumables, PPE, IV supplies",
        status: "active",
      },
      {
        company: "PharmaCo Wholesale",
        contactPerson: "David Chen",
        email: "dchen@pharmacowholesale.com",
        phone: "+1-312-555-0202",
        address: "88 Commerce Blvd, Aurora, IL",
        products: "Prescription drugs, controlled substances, IV fluids",
        status: "active",
      },
      {
        company: "BioTech Diagnostics",
        contactPerson: "Sonia Patel",
        email: "sonia@biotechdiag.com",
        phone: "+1-630-555-0203",
        address: "200 Science Park, Naperville, IL",
        products: "Lab reagents, diagnostic kits, culture media",
        status: "active",
      },
      {
        company: "Apex Medical Devices",
        contactPerson: "Marcus Webb",
        email: "mwebb@apexmeddevices.com",
        phone: "+1-847-555-0204",
        address: "1010 Innovation Way, Evanston, IL",
        products: "Imaging systems, patient monitors, surgical equipment",
        status: "active",
      },
      {
        company: "CleanServ Facilities",
        contactPerson: "Tanya Brooks",
        email: "tanya@cleanserv.com",
        phone: "+1-217-555-0205",
        address: "330 Service Rd, Decatur, IL",
        products: "Linen, janitorial supplies, facility maintenance",
        status: "active",
      },
    ])
    .returning();

  const vendorMap = Object.fromEntries(vendors.map((v) => [v.company, v.id]));

  // ── 4. Employees (incl. doctors) ──────────────────────────────────────────
  console.log("  employees...");
  const employees = await db
    .insert(employeesTable)
    .values([
      // Doctors
      {
        firstName: "Eleanor",
        lastName: "Voss",
        gender: "female",
        departmentId: deptMap["Cardiology"],
        designation: "Senior Cardiologist",
        phone: "+1-217-555-1001",
        email: "evoss@nexushospital.org",
        salary: "18500.00",
        address: "22 Maple St, Springfield, IL",
        status: "active",
        joiningDate: "2018-03-15",
        isDoctor: true,
        licenseNumber: "IL-MD-44821",
        specialization: "Interventional Cardiology",
        qualification: "MD, FACC",
        yearsExperience: 15,
      },
      {
        firstName: "James",
        lastName: "Okonkwo",
        gender: "male",
        departmentId: deptMap["Neurology"],
        designation: "Neurologist",
        phone: "+1-217-555-1002",
        email: "jokonkwo@nexushospital.org",
        salary: "17200.00",
        address: "45 Oak Ave, Springfield, IL",
        status: "active",
        joiningDate: "2019-07-01",
        isDoctor: true,
        licenseNumber: "IL-MD-55310",
        specialization: "Stroke & Epilepsy",
        qualification: "MD, PhD",
        yearsExperience: 12,
      },
      {
        firstName: "Maria",
        lastName: "Reyes",
        gender: "female",
        departmentId: deptMap["Emergency Medicine"],
        designation: "Emergency Physician",
        phone: "+1-217-555-1003",
        email: "mreyes@nexushospital.org",
        salary: "16500.00",
        address: "8 Pine Rd, Springfield, IL",
        status: "active",
        joiningDate: "2020-01-10",
        isDoctor: true,
        licenseNumber: "IL-MD-61042",
        specialization: "Emergency & Trauma",
        qualification: "MD",
        yearsExperience: 9,
      },
      {
        firstName: "Samuel",
        lastName: "Wright",
        gender: "male",
        departmentId: deptMap["Orthopedics"],
        designation: "Orthopedic Surgeon",
        phone: "+1-217-555-1004",
        email: "swright@nexushospital.org",
        salary: "21000.00",
        address: "77 Birch Ln, Springfield, IL",
        status: "active",
        joiningDate: "2017-05-20",
        isDoctor: true,
        licenseNumber: "IL-MD-37901",
        specialization: "Joint Replacement",
        qualification: "MD, FACS",
        yearsExperience: 18,
      },
      {
        firstName: "Priya",
        lastName: "Nair",
        gender: "female",
        departmentId: deptMap["Oncology"],
        designation: "Oncologist",
        phone: "+1-217-555-1005",
        email: "pnair@nexushospital.org",
        salary: "19800.00",
        address: "33 Willow Ct, Springfield, IL",
        status: "active",
        joiningDate: "2019-09-01",
        isDoctor: true,
        licenseNumber: "IL-MD-58843",
        specialization: "Hematological Oncology",
        qualification: "MD, DM",
        yearsExperience: 11,
      },
      {
        firstName: "Lucas",
        lastName: "Ferreira",
        gender: "male",
        departmentId: deptMap["Pediatrics"],
        designation: "Pediatrician",
        phone: "+1-217-555-1006",
        email: "lferreira@nexushospital.org",
        salary: "14500.00",
        address: "101 Elm St, Springfield, IL",
        status: "active",
        joiningDate: "2021-02-15",
        isDoctor: true,
        licenseNumber: "IL-MD-70112",
        specialization: "Neonatology",
        qualification: "MD, DCH",
        yearsExperience: 7,
      },
      // Non-doctor staff
      {
        firstName: "Hannah",
        lastName: "Cole",
        gender: "female",
        departmentId: deptMap["Laboratory"],
        designation: "Lab Technician",
        phone: "+1-217-555-2001",
        email: "hcole@nexushospital.org",
        salary: "5200.00",
        address: "55 Cedar Dr, Springfield, IL",
        status: "active",
        joiningDate: "2020-06-01",
        isDoctor: false,
      },
      {
        firstName: "Robert",
        lastName: "Banks",
        gender: "male",
        departmentId: deptMap["Pharmacy"],
        designation: "Pharmacist",
        phone: "+1-217-555-2002",
        email: "rbanks@nexushospital.org",
        salary: "7800.00",
        address: "99 Ash Blvd, Springfield, IL",
        status: "active",
        joiningDate: "2018-11-01",
        isDoctor: false,
        qualification: "PharmD",
      },
      {
        firstName: "Fatima",
        lastName: "Hassan",
        gender: "female",
        departmentId: deptMap["Administration"],
        designation: "HR Manager",
        phone: "+1-217-555-2003",
        email: "fhassan@nexushospital.org",
        salary: "6500.00",
        address: "12 Spruce Ave, Springfield, IL",
        status: "active",
        joiningDate: "2016-04-01",
        isDoctor: false,
      },
      {
        firstName: "Carlos",
        lastName: "Mendez",
        gender: "male",
        departmentId: deptMap["Radiology"],
        designation: "Radiographer",
        phone: "+1-217-555-2004",
        email: "cmendez@nexushospital.org",
        salary: "6200.00",
        address: "28 Poplar Ln, Springfield, IL",
        status: "active",
        joiningDate: "2021-08-15",
        isDoctor: false,
      },
    ])
    .returning();

  const doctors = employees.filter((e) => e.isDoctor);
  const [dr_voss, dr_okonkwo, dr_reyes, dr_wright, dr_nair, dr_ferreira] = doctors;

  // ── 5. Patients ───────────────────────────────────────────────────────────
  console.log("  patients...");
  const patients = await db
    .insert(patientsTable)
    .values([
      {
        firstName: "George",
        lastName: "Mitchell",
        gender: "male",
        age: 58,
        dateOfBirth: "1966-03-12",
        address: "410 Lincoln Ave, Springfield, IL",
        phone: "+1-217-555-3001",
        email: "gmitchell@email.com",
        emergencyContact: "Susan Mitchell: +1-217-555-3002",
        patientType: "inpatient",
        bloodGroup: "A+",
        disease: "Coronary Artery Disease",
        admissionDate: "2026-07-10",
        status: "admitted",
        assignedDoctorId: dr_voss.id,
        notes: "Scheduled for PCI next week",
      },
      {
        firstName: "Linda",
        lastName: "Torres",
        gender: "female",
        age: 45,
        dateOfBirth: "1981-09-22",
        address: "88 Grant St, Springfield, IL",
        phone: "+1-217-555-3003",
        email: "ltorres@email.com",
        emergencyContact: "Marco Torres: +1-217-555-3004",
        patientType: "outpatient",
        bloodGroup: "O-",
        disease: "Migraine Disorder",
        admissionDate: "2026-07-14",
        status: "admitted",
        assignedDoctorId: dr_okonkwo.id,
        notes: "Recurring migraine episodes, MRI pending",
      },
      {
        firstName: "Thomas",
        lastName: "Park",
        gender: "male",
        age: 34,
        dateOfBirth: "1992-05-05",
        address: "5 Harrison Rd, Springfield, IL",
        phone: "+1-217-555-3005",
        patientType: "emergency",
        bloodGroup: "B+",
        disease: "Appendicitis",
        admissionDate: "2026-07-15",
        status: "admitted",
        assignedDoctorId: dr_reyes.id,
        notes: "Presented to ER with acute abdominal pain",
      },
      {
        firstName: "Amelia",
        lastName: "Johnson",
        gender: "female",
        age: 67,
        dateOfBirth: "1959-11-30",
        address: "220 Jefferson St, Springfield, IL",
        phone: "+1-217-555-3006",
        email: "ajohnson@email.com",
        patientType: "inpatient",
        bloodGroup: "AB+",
        disease: "Osteoarthritis — Bilateral Knee",
        admissionDate: "2026-07-08",
        status: "admitted",
        assignedDoctorId: dr_wright.id,
        notes: "Awaiting knee replacement surgery",
      },
      {
        firstName: "Noah",
        lastName: "Patel",
        gender: "male",
        age: 52,
        dateOfBirth: "1974-02-18",
        address: "77 Monroe Blvd, Springfield, IL",
        phone: "+1-217-555-3007",
        email: "npatel@email.com",
        patientType: "outpatient",
        bloodGroup: "O+",
        disease: "Acute Myeloid Leukemia",
        admissionDate: "2026-06-20",
        status: "admitted",
        assignedDoctorId: dr_nair.id,
        notes: "Cycle 2 of induction chemotherapy",
      },
      {
        firstName: "Olivia",
        lastName: "Scott",
        gender: "female",
        age: 4,
        dateOfBirth: "2022-04-11",
        address: "33 Adams Ct, Springfield, IL",
        phone: "+1-217-555-3008",
        patientType: "inpatient",
        bloodGroup: "A-",
        disease: "Febrile Seizure",
        admissionDate: "2026-07-15",
        status: "admitted",
        assignedDoctorId: dr_ferreira.id,
        notes: "Stable, monitoring for 24 hrs",
      },
      {
        firstName: "William",
        lastName: "Harris",
        gender: "male",
        age: 71,
        dateOfBirth: "1955-08-03",
        address: "600 Washington Ave, Springfield, IL",
        phone: "+1-217-555-3009",
        email: "wharris@email.com",
        patientType: "inpatient",
        bloodGroup: "B-",
        disease: "Ischemic Stroke",
        admissionDate: "2026-07-12",
        status: "admitted",
        assignedDoctorId: dr_okonkwo.id,
        notes: "tPA administered; physiotherapy ongoing",
      },
      {
        firstName: "Sophia",
        lastName: "Lee",
        gender: "female",
        age: 29,
        dateOfBirth: "1997-01-14",
        address: "18 Madison St, Springfield, IL",
        phone: "+1-217-555-3010",
        patientType: "outpatient",
        bloodGroup: "A+",
        disease: "Type 1 Diabetes — Follow-up",
        admissionDate: "2026-07-13",
        dischargeDate: "2026-07-13",
        status: "discharged",
        assignedDoctorId: dr_ferreira.id,
        notes: "Insulin adjustment, follow up in 4 weeks",
      },
    ])
    .returning();

  const [pt_mitchell, pt_torres, pt_park, pt_johnson, pt_patel, pt_scott, pt_harris, pt_lee] = patients;

  // ── 6. Vitals ─────────────────────────────────────────────────────────────
  console.log("  vitals...");
  await db.insert(vitalsTable).values([
    { patientId: pt_mitchell.id, temperature: "36.8", pulse: 82, systolicBp: 148, diastolicBp: 92, respiration: 18, weight: "91.2", height: "178.0", oxygenSaturation: "98.0", recordedBy: "Nurse Davis", recordedAt: new Date("2026-07-10T08:30:00Z") },
    { patientId: pt_mitchell.id, temperature: "37.1", pulse: 78, systolicBp: 142, diastolicBp: 88, respiration: 17, weight: "91.0", height: "178.0", oxygenSaturation: "97.5", recordedBy: "Nurse Davis", recordedAt: new Date("2026-07-13T08:00:00Z") },
    { patientId: pt_torres.id, temperature: "37.0", pulse: 74, systolicBp: 122, diastolicBp: 78, respiration: 16, weight: "63.5", height: "162.0", oxygenSaturation: "99.0", recordedBy: "Nurse Wilson", recordedAt: new Date("2026-07-14T10:15:00Z") },
    { patientId: pt_park.id, temperature: "38.2", pulse: 110, systolicBp: 130, diastolicBp: 85, respiration: 22, weight: "75.0", height: "175.0", oxygenSaturation: "96.0", recordedBy: "Nurse Wilson", recordedAt: new Date("2026-07-15T02:45:00Z") },
    { patientId: pt_johnson.id, temperature: "36.5", pulse: 68, systolicBp: 135, diastolicBp: 80, respiration: 15, weight: "82.3", height: "160.0", oxygenSaturation: "98.5", recordedBy: "Nurse Davis", recordedAt: new Date("2026-07-08T09:00:00Z") },
    { patientId: pt_patel.id, temperature: "37.3", pulse: 88, systolicBp: 118, diastolicBp: 72, respiration: 19, weight: "76.8", height: "172.0", oxygenSaturation: "97.0", recordedBy: "Nurse Chen", recordedAt: new Date("2026-07-10T11:00:00Z") },
    { patientId: pt_harris.id, temperature: "37.8", pulse: 95, systolicBp: 165, diastolicBp: 98, respiration: 20, weight: "88.0", height: "180.0", oxygenSaturation: "94.0", bloodSugar: "142.0", recordedBy: "Nurse Chen", recordedAt: new Date("2026-07-12T06:20:00Z") },
    { patientId: pt_scott.id, temperature: "38.8", pulse: 118, systolicBp: 92, diastolicBp: 60, respiration: 28, weight: "16.5", height: "102.0", oxygenSaturation: "95.0", recordedBy: "Nurse Wilson", recordedAt: new Date("2026-07-15T04:10:00Z") },
  ]);

  // ── 7. Medicines ──────────────────────────────────────────────────────────
  console.log("  medicines...");
  const medicines = await db
    .insert(medicinesTable)
    .values([
      { name: "Aspirin 81mg", category: "tablet", vendorId: vendorMap["PharmaCo Wholesale"], quantity: 2400, minimumStock: 300, purchasePrice: "0.05", sellingPrice: "0.15", expiryDate: "2027-12-31", description: "Acetylsalicylic acid — antiplatelet", status: "active" },
      { name: "Metoprolol 25mg", category: "tablet", vendorId: vendorMap["PharmaCo Wholesale"], quantity: 1800, minimumStock: 200, purchasePrice: "0.12", sellingPrice: "0.40", expiryDate: "2028-03-31", description: "Beta-blocker — cardiac", status: "active" },
      { name: "Lisinopril 10mg", category: "tablet", vendorId: vendorMap["PharmaCo Wholesale"], quantity: 1500, minimumStock: 200, purchasePrice: "0.08", sellingPrice: "0.30", expiryDate: "2028-06-30", description: "ACE inhibitor — hypertension", status: "active" },
      { name: "Amoxicillin 500mg", category: "capsule", vendorId: vendorMap["PharmaCo Wholesale"], quantity: 3200, minimumStock: 400, purchasePrice: "0.18", sellingPrice: "0.65", expiryDate: "2027-09-30", description: "Broad-spectrum antibiotic", status: "active" },
      { name: "Ondansetron 4mg", category: "tablet", vendorId: vendorMap["PharmaCo Wholesale"], quantity: 950, minimumStock: 150, purchasePrice: "0.22", sellingPrice: "0.80", expiryDate: "2027-11-30", description: "Antiemetic — nausea/vomiting", status: "active" },
      { name: "Normal Saline 0.9% 1L", category: "injection", vendorId: vendorMap["MedSupply Pro"], quantity: 480, minimumStock: 100, purchasePrice: "1.50", sellingPrice: "5.00", expiryDate: "2027-08-31", description: "IV fluid — sodium chloride 0.9%", status: "active" },
      { name: "Insulin Glargine 100IU/mL", category: "injection", vendorId: vendorMap["PharmaCo Wholesale"], quantity: 120, minimumStock: 30, purchasePrice: "18.00", sellingPrice: "55.00", expiryDate: "2026-12-31", description: "Long-acting basal insulin", status: "active" },
      { name: "Paracetamol 500mg", category: "tablet", vendorId: vendorMap["PharmaCo Wholesale"], quantity: 5000, minimumStock: 500, purchasePrice: "0.03", sellingPrice: "0.10", expiryDate: "2028-01-31", description: "Analgesic / antipyretic", status: "active" },
    ])
    .returning();

  // ── 8. Prescriptions ──────────────────────────────────────────────────────
  console.log("  prescriptions...");
  await db.insert(prescriptionsTable).values([
    {
      patientId: pt_mitchell.id,
      doctorId: dr_voss.id,
      prescribedDate: "2026-07-10",
      notes: "Take with food. Monitor blood pressure daily.",
      status: "active",
      items: [
        { medicineId: medicines[0].id, name: "Aspirin 81mg", dosage: "81mg", frequency: "once daily", duration: "30 days" },
        { medicineId: medicines[1].id, name: "Metoprolol 25mg", dosage: "25mg", frequency: "twice daily", duration: "30 days" },
        { medicineId: medicines[2].id, name: "Lisinopril 10mg", dosage: "10mg", frequency: "once daily", duration: "30 days" },
      ],
    },
    {
      patientId: pt_torres.id,
      doctorId: dr_okonkwo.id,
      prescribedDate: "2026-07-14",
      notes: "Avoid bright screens. Rest in dark room during episodes.",
      status: "active",
      items: [
        { medicineId: medicines[7].id, name: "Paracetamol 500mg", dosage: "1g", frequency: "every 6 hrs as needed", duration: "5 days" },
      ],
    },
    {
      patientId: pt_park.id,
      doctorId: dr_reyes.id,
      prescribedDate: "2026-07-15",
      notes: "NPO from midnight. IV fluids running.",
      status: "active",
      items: [
        { medicineId: medicines[5].id, name: "Normal Saline 0.9% 1L", dosage: "1L", frequency: "over 8 hrs IV", duration: "until surgery" },
        { medicineId: medicines[3].id, name: "Amoxicillin 500mg", dosage: "500mg", frequency: "every 8 hrs IV", duration: "3 days" },
        { medicineId: medicines[4].id, name: "Ondansetron 4mg", dosage: "4mg", frequency: "every 8 hrs as needed", duration: "3 days" },
      ],
    },
    {
      patientId: pt_lee.id,
      doctorId: dr_ferreira.id,
      prescribedDate: "2026-07-13",
      notes: "Review HbA1c in 3 months.",
      status: "dispensed",
      items: [
        { medicineId: medicines[6].id, name: "Insulin Glargine 100IU/mL", dosage: "20 units", frequency: "once nightly SC", duration: "90 days" },
      ],
    },
  ]);

  // ── 9. Lab Reports ────────────────────────────────────────────────────────
  console.log("  lab reports...");
  await db.insert(labReportsTable).values([
    { patientId: pt_mitchell.id, doctorId: dr_voss.id, technicianName: "Hannah Cole", testType: "Lipid Panel", result: "Total Cholesterol 240 mg/dL, LDL 165 mg/dL, HDL 38 mg/dL, Triglycerides 210 mg/dL", remarks: "Elevated LDL — statin therapy recommended", status: "completed", reportDate: "2026-07-11" },
    { patientId: pt_mitchell.id, doctorId: dr_voss.id, technicianName: "Hannah Cole", testType: "Troponin I", result: "0.04 ng/mL (Normal < 0.04)", remarks: "Borderline positive, repeat in 6 hrs", status: "completed", reportDate: "2026-07-10" },
    { patientId: pt_torres.id, doctorId: dr_okonkwo.id, technicianName: "Carlos Mendez", testType: "MRI Brain", result: "No acute infarct. Minor periventricular white matter changes consistent with migraine.", remarks: "Neuropsychological follow-up recommended", status: "completed", reportDate: "2026-07-14" },
    { patientId: pt_park.id, doctorId: dr_reyes.id, technicianName: "Hannah Cole", testType: "CBC", result: "WBC 18.2 x10³/µL, Hgb 14.1 g/dL, Plt 310 x10³/µL", remarks: "Elevated WBC consistent with infection/inflammation", status: "completed", reportDate: "2026-07-15" },
    { patientId: pt_patel.id, doctorId: dr_nair.id, technicianName: "Hannah Cole", testType: "Bone Marrow Biopsy", result: "Hypercellular marrow with 45% blasts. AML M4 morphology confirmed.", remarks: "Cytogenetics pending. Start induction per protocol.", status: "completed", reportDate: "2026-06-21" },
    { patientId: pt_harris.id, doctorId: dr_okonkwo.id, technicianName: "Carlos Mendez", testType: "CT Head Non-Contrast", result: "Left MCA territory acute ischemic infarct. No hemorrhage.", remarks: "tPA administered urgently.", status: "completed", reportDate: "2026-07-12" },
    { patientId: pt_lee.id, doctorId: dr_ferreira.id, technicianName: "Hannah Cole", testType: "HbA1c", result: "9.2%", remarks: "Poor glycemic control — insulin dose adjustment required", status: "completed", reportDate: "2026-07-13" },
    { patientId: pt_scott.id, doctorId: dr_ferreira.id, technicianName: "Hannah Cole", testType: "Metabolic Panel", result: "Pending", remarks: "Awaiting results", status: "pending", reportDate: "2026-07-15" },
  ]);

  // ── 10. Surgeries ─────────────────────────────────────────────────────────
  console.log("  surgeries...");
  await db.insert(surgeriesTable).values([
    { patientId: pt_park.id, surgeonId: dr_reyes.id, departmentId: deptMap["Emergency Medicine"], scheduledDate: "2026-07-15", operatingRoom: "OR-2", diagnosis: "Acute Appendicitis", procedure: "Laparoscopic Appendicectomy", status: "scheduled", notes: "Prophylactic antibiotics administered" },
    { patientId: pt_johnson.id, surgeonId: dr_wright.id, departmentId: deptMap["Orthopedics"], scheduledDate: "2026-07-18", operatingRoom: "OR-4", diagnosis: "End-Stage Osteoarthritis, Bilateral Knee", procedure: "Bilateral Total Knee Replacement", status: "scheduled", notes: "Blood typed and crossed. Autologous blood donated." },
    { patientId: pt_mitchell.id, surgeonId: dr_voss.id, departmentId: deptMap["Cardiology"], scheduledDate: "2026-07-22", operatingRoom: "Cath Lab 1", diagnosis: "Coronary Artery Disease — LAD stenosis 85%", procedure: "Percutaneous Coronary Intervention with Drug-Eluting Stent", status: "scheduled", notes: "Patient on dual antiplatelet therapy" },
    { patientId: pt_patel.id, surgeonId: dr_nair.id, departmentId: deptMap["Oncology"], scheduledDate: "2026-06-15", operatingRoom: "Bone Marrow Unit", diagnosis: "AML — Remission induction", procedure: "Bone Marrow Biopsy", status: "completed", notes: "Results confirmed AML M4." },
  ]);

  // ── 11. Inventory ─────────────────────────────────────────────────────────
  console.log("  inventory...");
  await db.insert(inventoryTable).values([
    { name: "Surgical Gloves (S)", category: "consumables", vendorId: vendorMap["MedSupply Pro"], departmentId: deptMap["Emergency Medicine"], quantity: 240, unit: "box", purchaseDate: "2026-07-01", status: "available" },
    { name: "Surgical Gloves (M)", category: "consumables", vendorId: vendorMap["MedSupply Pro"], departmentId: deptMap["Emergency Medicine"], quantity: 310, unit: "box", purchaseDate: "2026-07-01", status: "available" },
    { name: "Surgical Gloves (L)", category: "consumables", vendorId: vendorMap["MedSupply Pro"], departmentId: deptMap["Orthopedics"], quantity: 195, unit: "box", purchaseDate: "2026-07-01", status: "available" },
    { name: "3M N95 Respirator", category: "ppe", vendorId: vendorMap["MedSupply Pro"], departmentId: deptMap["Emergency Medicine"], quantity: 1200, unit: "piece", purchaseDate: "2026-06-15", status: "available" },
    { name: "IV Catheter 20G", category: "consumables", vendorId: vendorMap["MedSupply Pro"], departmentId: deptMap["Emergency Medicine"], quantity: 850, unit: "piece", purchaseDate: "2026-06-20", status: "available" },
    { name: "Surgical Suture 3-0", category: "surgical", vendorId: vendorMap["MedSupply Pro"], departmentId: deptMap["Orthopedics"], quantity: 320, unit: "pack", purchaseDate: "2026-07-05", status: "available" },
    { name: "Lab Reagent Kit CBC", category: "laboratory", vendorId: vendorMap["BioTech Diagnostics"], departmentId: deptMap["Laboratory"], quantity: 45, unit: "kit", purchaseDate: "2026-07-03", status: "available" },
    { name: "Patient Linen Set", category: "general", vendorId: vendorMap["CleanServ Facilities"], departmentId: deptMap["Administration"], quantity: 680, unit: "set", purchaseDate: "2026-07-01", status: "available" },
    { name: "Disposable Syringe 5mL", category: "consumables", vendorId: vendorMap["MedSupply Pro"], departmentId: deptMap["Pharmacy"], quantity: 3200, unit: "piece", purchaseDate: "2026-06-25", status: "available" },
  ]);

  // ── 12. Assets ────────────────────────────────────────────────────────────
  console.log("  assets...");
  await db.insert(assetsTable).values([
    { name: "Siemens MAGNETOM Vida 3T MRI", departmentId: deptMap["Radiology"], vendorId: vendorMap["Apex Medical Devices"], serialNumber: "SIE-MRI-20220041", purchaseDate: "2022-05-15", condition: "good", quantity: 1, status: "active" },
    { name: "GE Revolution CT Scanner", departmentId: deptMap["Radiology"], vendorId: vendorMap["Apex Medical Devices"], serialNumber: "GE-CT-20190187", purchaseDate: "2019-09-01", condition: "good", quantity: 1, status: "active" },
    { name: "Philips IntelliVue MX750 Monitor (ED Bay 1)", departmentId: deptMap["Emergency Medicine"], vendorId: vendorMap["Apex Medical Devices"], serialNumber: "PHI-MON-20231102", purchaseDate: "2023-01-10", condition: "good", quantity: 1, status: "active" },
    { name: "Philips IntelliVue MX750 Monitor (CCU)", departmentId: deptMap["Cardiology"], vendorId: vendorMap["Apex Medical Devices"], serialNumber: "PHI-MON-20231103", purchaseDate: "2023-01-10", condition: "good", quantity: 1, status: "active" },
    { name: "Karl Storz Laparoscopic Tower", departmentId: deptMap["Emergency Medicine"], vendorId: vendorMap["Apex Medical Devices"], serialNumber: "KS-LAP-20210055", purchaseDate: "2021-06-01", condition: "good", quantity: 1, status: "active" },
    { name: "Mindray DC-80 Ultrasound", departmentId: deptMap["Cardiology"], vendorId: vendorMap["Apex Medical Devices"], serialNumber: "MND-US-20230308", purchaseDate: "2023-03-15", condition: "good", quantity: 1, status: "active" },
    { name: "Honda EM5000 Generator", departmentId: deptMap["Administration"], vendorId: vendorMap["CleanServ Facilities"], serialNumber: "HON-GEN-20180022", purchaseDate: "2018-02-01", condition: "fair", quantity: 1, status: "maintenance" },
  ]);

  // ── 13. Accounting ────────────────────────────────────────────────────────
  console.log("  accounting...");
  await db.insert(accountingTable).values([
    // Payables
    { entryType: "payable", vendorId: vendorMap["PharmaCo Wholesale"], amount: "48250.00", description: "Pharmacy supplies — July 2026 order (INV-PC-2026-0081)", entryDate: "2026-07-01", status: "pending" },
    { entryType: "payable", vendorId: vendorMap["MedSupply Pro"], amount: "12800.00", description: "Surgical consumables — June 2026 (INV-MS-2026-0143)", entryDate: "2026-07-05", status: "paid" },
    { entryType: "payable", vendorId: vendorMap["BioTech Diagnostics"], amount: "9400.00", description: "Lab reagents — Q2 2026 (INV-BT-2026-0029)", entryDate: "2026-06-15", status: "partial" },
    { entryType: "payable", vendorId: vendorMap["Apex Medical Devices"], amount: "185000.00", description: "Annual maintenance — MRI & CT (INV-AM-2026-0012)", entryDate: "2026-07-10", status: "pending" },
    { entryType: "payable", vendorId: vendorMap["CleanServ Facilities"], amount: "5200.00", description: "Linen services — June 2026 (INV-CS-2026-0088)", entryDate: "2026-07-01", status: "paid" },
    // Receivables
    { entryType: "receivable", patientId: pt_mitchell.id, amount: "28500.00", description: "Inpatient — Cardiology — George Mitchell (RCV-2026-0441)", entryDate: "2026-07-10", status: "partial" },
    { entryType: "receivable", patientId: pt_johnson.id, amount: "35000.00", description: "Pre-op workup & room charges — Amelia Johnson (RCV-2026-0438)", entryDate: "2026-07-08", status: "paid" },
    { entryType: "receivable", patientId: pt_torres.id, amount: "4800.00", description: "Outpatient consult + MRI — Linda Torres (RCV-2026-0445)", entryDate: "2026-07-14", status: "pending" },
    { entryType: "receivable", patientId: pt_patel.id, amount: "52000.00", description: "Chemotherapy Cycle 2 — Noah Patel (RCV-2026-0421)", entryDate: "2026-06-20", status: "partial" },
    { entryType: "receivable", patientId: pt_lee.id, amount: "1200.00", description: "Outpatient diabetes follow-up — Sophia Lee (RCV-2026-0443)", entryDate: "2026-07-13", status: "paid" },
    { entryType: "receivable", patientId: pt_harris.id, amount: "41000.00", description: "Emergency admission — Stroke — William Harris (RCV-2026-0444)", entryDate: "2026-07-12", status: "partial" },
  ]);

  // ── 14. Payroll ───────────────────────────────────────────────────────────
  console.log("  payroll...");
  const payrollEntries = employees.map((emp) => {
    const gross = parseFloat(emp.salary ?? "5000");
    const tax = parseFloat((gross * 0.22).toFixed(2));
    const deductions = parseFloat((gross * 0.05).toFixed(2));
    const net = parseFloat((gross - tax - deductions).toFixed(2));
    const empIdx = employees.indexOf(emp) + 1;
    return {
      employeeId: emp.id,
      salary: gross.toFixed(2),
      bonus: "0.00",
      deductions: deductions.toFixed(2),
      tax: tax.toFixed(2),
      netSalary: net.toFixed(2),
      month: "2026-07",
      status: "pending" as const,
      receiptNumber: `PAY-2026-07-${String(empIdx).padStart(3, "0")}`,
      generatedDate: "2026-07-15",
    };
  });
  await db.insert(payrollTable).values(payrollEntries);

  // ── 15. Notifications ─────────────────────────────────────────────────────
  console.log("  notifications...");
  await db.insert(notificationsTable).values([
    { type: "low_stock", title: "Low Medication Stock Alert", message: "Insulin Glargine is near reorder level (120 vials remaining, min 30). Contact PharmaCo Wholesale.", isRead: false },
    { type: "surgery", title: "Surgery Scheduled — Thomas Park", message: "Laparoscopic appendicectomy for Thomas Park scheduled in OR-2 today at 14:00.", isRead: false },
    { type: "lab_report", title: "Lab Results Ready — Noah Patel", message: "Cytogenetics results for Noah Patel (AML) are now available in the Laboratory module.", isRead: false },
    { type: "payroll", title: "Overdue Payment — BioTech Diagnostics", message: "Invoice INV-BT-2026-0029 from BioTech Diagnostics is partially overdue (balance $4,700).", isRead: false },
    { type: "general", title: "MRI Maintenance Window", message: "Siemens MRI scheduled for annual calibration on 20 Jul 2026, 06:00–10:00. Radiology bookings paused.", isRead: true },
    { type: "general", title: "Staff Meeting — July 2026", message: "Monthly department heads meeting on 16 Jul 2026 at 09:00 in Conference Room A.", isRead: true },
  ]);

  // ── 16. Activity Log ──────────────────────────────────────────────────────
  console.log("  activity log...");
  await db.insert(activityLogTable).values([
    { type: "admission", description: "George Mitchell admitted to Cardiology under Dr. Eleanor Voss", relatedId: pt_mitchell.id, relatedName: "George Mitchell" },
    { type: "admission", description: "Thomas Park admitted via Emergency for acute appendicitis", relatedId: pt_park.id, relatedName: "Thomas Park" },
    { type: "surgery", description: "Laparoscopic appendicectomy scheduled for Thomas Park — OR-2", relatedId: pt_park.id, relatedName: "Thomas Park" },
    { type: "lab_report", description: "Lipid Panel results uploaded for George Mitchell by Hannah Cole", relatedId: pt_mitchell.id, relatedName: "George Mitchell" },
    { type: "prescription", description: "Prescription written for George Mitchell — aspirin, metoprolol, lisinopril by Dr. Voss", relatedId: pt_mitchell.id, relatedName: "George Mitchell" },
    { type: "payment", description: "$35,000 received from Amelia Johnson — Invoice RCV-2026-0438", relatedId: pt_johnson.id, relatedName: "Amelia Johnson" },
    { type: "inventory", description: "N95 Respirators restocked to 1,200 units by Procurement", relatedName: "N95 Respirator" },
    { type: "discharge", description: "Sophia Lee discharged after diabetes follow-up — insulin dose adjusted", relatedId: pt_lee.id, relatedName: "Sophia Lee" },
  ]);

  console.log("✅ Seed complete!");
  process.exit(0);
}

seed().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
