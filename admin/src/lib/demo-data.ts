/**
 * Demonstration Data Layer for School Transport Management System
 * 
 * IMPORTANT:
 * All figures, names, vehicle plates, and routes in this file are simulated
 * demonstration records for pilot review and UI demonstration.
 * No real parent, student, or financial data is stored here.
 */

export interface SummaryStat {
  id: string;
  label: string;
  value: string;
  changeLabel?: string;
  isPositive?: boolean;
  category: "students" | "buses" | "drivers" | "payments" | "outstanding" | "trips";
}

export interface ActivityItem {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  type: "registration" | "payment" | "bus" | "trip" | "driver";
}

export interface BusAllocation {
  id: string;
  busNumber: string;
  plateNumber: string;
  model: string;
  route: string;
  capacity: number;
  assignedStudents: number;
  driverName: string;
  driverPhone: string;
  status: "Completed" | "En Route" | "Standby" | "Maintenance";
}

export interface PaymentRecord {
  id: string;
  studentName: string;
  busRoute: string;
  amount: string;
  term: string;
  date: string;
  status: "Paid" | "Partial" | "Overdue";
}

export const DEMO_SUMMARY_STATS: SummaryStat[] = [
  {
    id: "students",
    label: "Total Students",
    value: "142",
    changeLabel: "+8 this term",
    isPositive: true,
    category: "students",
  },
  {
    id: "buses",
    label: "Total Buses",
    value: "6",
    changeLabel: "5 active / 1 standby",
    isPositive: true,
    category: "buses",
  },
  {
    id: "drivers",
    label: "Active Drivers",
    value: "5",
    changeLabel: "All verified & clocked in",
    isPositive: true,
    category: "drivers",
  },
  {
    id: "payments",
    label: "Payments Collected",
    value: "₦4,850,000",
    changeLabel: "88% of Term 2 target",
    isPositive: true,
    category: "payments",
  },
  {
    id: "outstanding",
    label: "Outstanding Balance",
    value: "₦620,000",
    changeLabel: "14 accounts pending",
    isPositive: false,
    category: "outstanding",
  },
  {
    id: "trips",
    label: "Trips Today",
    value: "11 / 12",
    changeLabel: "92% completed on time",
    isPositive: true,
    category: "trips",
  },
];

export const DEMO_BUS_ALLOCATIONS: BusAllocation[] = [
  {
    id: "bus-1",
    busNumber: "Bus 1",
    plateNumber: "APP-421-XY",
    model: "Toyota HiAce (18-seater)",
    route: "Ikeja / Maryland / Anthony",
    capacity: 18,
    assignedStudents: 18,
    driverName: "Musa Ibrahim",
    driverPhone: "+234 803 111 2233",
    status: "Completed",
  },
  {
    id: "bus-2",
    busNumber: "Bus 2",
    plateNumber: "KJA-889-AB",
    model: "Toyota Coaster (30-seater)",
    route: "Lekki Phase 1 / Ikate / Ajah",
    capacity: 30,
    assignedStudents: 28,
    driverName: "Babatunde Adeleke",
    driverPhone: "+234 802 333 4455",
    status: "En Route",
  },
  {
    id: "bus-3",
    busNumber: "Bus 3",
    plateNumber: "LSR-312-YZ",
    model: "Toyota Coaster (30-seater)",
    route: "Victoria Island / Ikoyi / Onikan",
    capacity: 30,
    assignedStudents: 26,
    driverName: "Emmanuel Okafor",
    driverPhone: "+234 814 555 6677",
    status: "Standby",
  },
  {
    id: "bus-4",
    busNumber: "Bus 4",
    plateNumber: "EKY-554-BC",
    model: "Toyota HiAce (18-seater)",
    route: "Surulere / Yaba / Akoka",
    capacity: 18,
    assignedStudents: 16,
    driverName: "Sunday Alabi",
    driverPhone: "+234 809 777 8899",
    status: "Completed",
  },
  {
    id: "bus-5",
    busNumber: "Bus 5",
    plateNumber: "BDG-708-CD",
    model: "Mercedes Sprinter (24-seater)",
    route: "Magodo / Shangisha / Gbagada",
    capacity: 24,
    assignedStudents: 22,
    driverName: "Kenneth Eze",
    driverPhone: "+234 818 999 0011",
    status: "En Route",
  },
  {
    id: "bus-6",
    busNumber: "Bus 6",
    plateNumber: "FKJ-119-DE",
    model: "Toyota HiAce (18-seater)",
    route: "Relief / Spare Unit (School Depot)",
    capacity: 18,
    assignedStudents: 0,
    driverName: "Depot Standby",
    driverPhone: "+234 800 000 0000",
    status: "Maintenance",
  },
];

export const DEMO_PAYMENT_RECORDS: PaymentRecord[] = [
  {
    id: "pay-1",
    studentName: "Chioma Okon",
    busRoute: "Lekki Phase 1",
    amount: "₦85,000",
    term: "Term 2, 2026/2027",
    date: "Today, 11:30 AM",
    status: "Paid",
  },
  {
    id: "pay-2",
    studentName: "Femi Balogun",
    busRoute: "Ikeja / Maryland",
    amount: "₦45,000",
    term: "Term 2, 2026/2027",
    date: "Yesterday, 04:15 PM",
    status: "Partial",
  },
  {
    id: "pay-3",
    studentName: "Zainab Danjuma",
    busRoute: "Victoria Island",
    amount: "₦90,000",
    term: "Term 2, 2026/2027",
    date: "26 Nov 2026",
    status: "Paid",
  },
  {
    id: "pay-4",
    studentName: "David Adeleke",
    busRoute: "Magodo Phase 2",
    amount: "₦85,000",
    term: "Term 2, 2026/2027",
    date: "Due 20 Nov 2026",
    status: "Overdue",
  },
  {
    id: "pay-5",
    studentName: "Emeka Nwosu",
    busRoute: "Surulere / Yaba",
    amount: "₦80,000",
    term: "Term 2, 2026/2027",
    date: "25 Nov 2026",
    status: "Paid",
  },
];

export const DEMO_RECENT_ACTIVITIES: ActivityItem[] = [
  {
    id: "act-1",
    title: "Student Registration",
    description: "Tobi Adeyemi enrolled in Lekki Phase 1 Route (Bus 2)",
    timestamp: "25 minutes ago",
    type: "registration",
  },
  {
    id: "act-2",
    title: "Payment Received",
    description: "₦85,000 received for Chioma Okon (Term 2 Full Payment)",
    timestamp: "1 hour ago",
    type: "payment",
  },
  {
    id: "act-3",
    title: "Trip Completed",
    description: "Bus 1 completed Morning Pickup Run (18/18 students safely arrived)",
    timestamp: "3 hours ago",
    type: "trip",
  },
  {
    id: "act-4",
    title: "Driver Clock-in",
    description: "Babatunde Adeleke clocked in for Bus 2 Afternoon Run",
    timestamp: "4 hours ago",
    type: "driver",
  },
  {
    id: "act-5",
    title: "Bus Allocation Updated",
    description: "Bus 5 assigned new pickup point: Magodo Phase 2 Gate",
    timestamp: "Yesterday",
    type: "bus",
  },
];
