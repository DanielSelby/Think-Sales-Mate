import {
  LayoutDashboard, ShoppingCart, Boxes, Users, Contact,
  Wallet, Landmark, Receipt, Package, FolderKanban, BookOpen,
  BarChart3, Settings, Sparkles, TrendingUp,
  ChevronLeft, ChevronRight, ChevronDown,
  Truck, ClipboardEdit, ClipboardList, Users2, FileText, Tag,
  PlusCircle, List, ShoppingBag, LayoutGrid, CalendarClock, Layers, Upload, Clock3,
  Inbox, MessageSquare, DollarSign, GitMerge, ClipboardCheck, ShieldCheck, ShieldAlert,
  Star, Building2, UserPlus, GraduationCap, PackageCheck, Network, WifiOff, Route, Barcode,
  Utensils, Bell, Link2, Lock,
  Wrench, CreditCard,
  Percent,
} from "lucide-react";

export interface NavChild {
  label: string;
  href: string;
  icon?: React.ComponentType<{ className?: string }>;
  restaurantIntegration?: boolean;
  alwaysVisible?: boolean;
  section?: string;
}

export interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  status: "live" | "soon";
  children?: NavChild[];
  alwaysVisible?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, status: "live" },
  { label: "Approval Center", href: "/approvals", icon: ClipboardCheck, status: "live" },
  { label: "Attendance Management", href: "/hrm/attendance", icon: CalendarClock, status: "live", alwaysVisible: true },
  {
    label: "Think Education", href: "/education/dashboard", icon: GraduationCap, status: "live",
    children: [
      { label: "Dashboard", href: "/education/dashboard", icon: LayoutDashboard, section: "Overview" },
      { label: "Approvals & Attention", href: "/education/approvals", icon: ClipboardCheck, section: "Overview" },
      { label: "Students", href: "/education/students", icon: Users, section: "Students & Admissions" },
      { label: "Parents & Guardians", href: "/education/guardians", icon: Users2, section: "Students & Admissions" },
      { label: "Admissions", href: "/education/admissions", icon: UserPlus, section: "Students & Admissions" },
      { label: "Promotion & Graduation", href: "/education/promotion", icon: TrendingUp, section: "Students & Admissions" },
      { label: "Transfer Register", href: "/education/transfers", icon: Truck, section: "Students & Admissions" },
      { label: "Request Student Transfer", href: "/education/transfers/request", icon: PlusCircle, section: "Students & Admissions" },
      { label: "Academic Management", href: "/education/academics", icon: GraduationCap, section: "Teaching & Academics" },
      { label: "Classes & Sections", href: "/education/academics?tab=classes", icon: Users2, section: "Teaching & Academics" },
      { label: "Departments", href: "/education/academics/departments", icon: Building2, section: "Teaching & Academics" },
      { label: "Student Attendance", href: "/education/attendance", icon: CalendarClock, section: "Teaching & Academics" },
      { label: "Staff Attendance", href: "/education/attendance/staff", icon: CalendarClock, section: "Teaching & Academics" },
      { label: "Timetables", href: "/education/timetables", icon: ClipboardList, section: "Teaching & Academics" },
      { label: "Examinations", href: "/education/examinations", icon: ClipboardCheck, section: "Teaching & Academics" },
      { label: "Results & Report Cards", href: "/education/results", icon: FileText, section: "Teaching & Academics" },
      { label: "Organization & Branches", href: "/education/organization", icon: Building2, section: "Campus Operations" },
      { label: "Staff", href: "/education/staff", icon: Users2, section: "Campus Operations" },
      { label: "Staff Leave", href: "/education/staff/leave", icon: CalendarClock, section: "Campus Operations" },
      { label: "Staff Transfer Register", href: "/education/staff/transfers", icon: Truck, section: "Campus Operations" },
      { label: "Request Staff Transfer", href: "/education/staff/transfers/request", icon: PlusCircle, section: "Campus Operations" },
      { label: "Library", href: "/education/library", icon: List, section: "Campus Operations" },
      { label: "Transport", href: "/education/transport", icon: Truck, section: "Campus Operations" },
      { label: "Inventory List", href: "/education/inventory", icon: Package, section: "Campus Operations" },
      { label: "Procurement & Suppliers", href: "/education/procurement", icon: ShoppingBag, section: "Campus Operations" },
      { label: "Security Dashboard", href: "/education/security#dashboard", icon: ShieldCheck, section: "School Security" },
      { label: "Visitor Registration & Logbook", href: "/education/security#visitors", icon: Contact, section: "School Security" },
      { label: "Visitor Approvals", href: "/education/security#approvals", icon: ClipboardCheck, section: "School Security" },
      { label: "Student Pickup Verification", href: "/education/security#pickups", icon: ShieldCheck, section: "School Security" },
      { label: "Contractor & Supplier Visits", href: "/education/security#contractors", icon: Truck, section: "School Security" },
      { label: "Security Incidents", href: "/education/security#incidents", icon: ShieldAlert, section: "School Security" },
      { label: "Restricted Access Register", href: "/education/security#restricted", icon: Lock, section: "School Security" },
      { label: "Security Reports", href: "/education/security#reports", icon: BarChart3, section: "School Security" },
      { label: "Fees & Finance", href: "/education/finance", icon: Wallet, section: "Finance" },
      { label: "Class Fee Structures", href: "/education/finance/structures", icon: BookOpen, section: "Finance", alwaysVisible: true },
      { label: "Fee Categories", href: "/education/finance/categories", icon: Tag, section: "Finance" },
      { label: "Billing Batches", href: "/education/finance/billing", icon: Receipt, section: "Finance" },
      { label: "Scholarships & Discounts", href: "/education/finance/concessions", icon: Percent, section: "Finance" },
      { label: "Optional Services", href: "/education/finance/optional-services", icon: DollarSign, section: "Finance" },
      { label: "Fee Payments", href: "/education/finance/payments", icon: CreditCard, section: "Finance" },
      { label: "Payment Plans", href: "/education/finance/payment-plans", icon: CalendarClock, section: "Finance" },
      { label: "Accounting", href: "/education/accounting", icon: Landmark, section: "Finance", alwaysVisible: true },
      { label: "Expenses", href: "/education/expenses", icon: Tag, section: "Finance" },
      { label: "Communication", href: "/education/communication", icon: MessageSquare, section: "Communication & Records" },
      { label: "AI Assistant", href: "/education/ai", icon: Sparkles, section: "Communication & Records" },
      { label: "Documents", href: "/education/documents", icon: FileText, section: "Communication & Records" },
      { label: "Notifications", href: "/education/notifications", icon: Bell, section: "Communication & Records" },
      { label: "Audit & Activity", href: "/education/activity", icon: ClipboardList, section: "Communication & Records" },
      { label: "Reports", href: "/education/reports", icon: BarChart3, section: "Communication & Records" },
      { label: "Offline Center", href: "/education/offline", icon: WifiOff, section: "Communication & Records" },
      { label: "User Management", href: "/education/settings/users", icon: Users2, section: "Administration" },
      { label: "Roles & Permissions", href: "/education/settings/roles", icon: ShieldCheck, section: "Administration" },
      { label: "Google Classroom", href: "/education/settings/integrations/google-classroom", icon: Link2, section: "Administration" },
      { label: "Settings", href: "/education/settings", icon: Settings, section: "Administration" },
      { label: "Portal Links", href: "/education/settings/portals", icon: Link2, section: "Administration" },
    ],
  },
  {
    label: "Think Service & Repairs", href: "/service-center", icon: Wrench, status: "live",
    children: [
      { label: "Dashboard", href: "/service-center/dashboard", icon: LayoutDashboard },
      { label: "Service Jobs", href: "/service-center#service-jobs", icon: ClipboardList },
      { label: "Appointments", href: "/service-center/appointments", icon: CalendarClock },
      { label: "Customers", href: "/service-center/customers", icon: Contact },
      { label: "Technicians", href: "/service-center/technicians", icon: Users },
      { label: "Quotations", href: "/service-center/quotations", icon: FileText },
      { label: "Invoices", href: "/service-center/invoices", icon: Receipt },
      { label: "Inventory", href: "/inventory", icon: Package },
      { label: "Suppliers", href: "/purchases/suppliers", icon: Truck },
      { label: "Warranty", href: "/service-center/warranty", icon: ShieldCheck },
      { label: "Communications", href: "/service-center?view=communications", icon: MessageSquare },
      { label: "Reports", href: "/service-center/reports", icon: BarChart3 },
      { label: "Staff & Roles", href: "/settings/team", icon: Users2 },
      { label: "Settings", href: "/settings", icon: Settings },
      { label: "Subscription", href: "/subscription-status", icon: Wallet },
    ],
  },
  {
    label: "Restaurant", href: "/restaurant", icon: Utensils, status: "live",
    children: [
      { label: "Restaurant Dashboard", href: "/restaurant/dashboard", icon: LayoutDashboard },
      { label: "Close of Day", href: "/restaurant/close-day", icon: ClipboardCheck },
      { label: "Orders & Kitchen", href: "/restaurant", icon: ClipboardCheck },
      { label: "Kitchen Display", href: "/restaurant?view=kitchen", icon: Utensils },
      { label: "Restaurant POS", href: "/restaurant/pos", icon: ShoppingCart },
      { label: "Menu Management", href: "/restaurant?view=menu", icon: List },
      { label: "Online Ordering", href: "/restaurant?view=online-ordering", icon: ShoppingBag },
      { label: "Reservations", href: "/restaurant?view=reservations", icon: CalendarClock },
      { label: "Catering & Events", href: "/restaurant?view=catering", icon: CalendarClock },
      { label: "Reports & Analytics", href: "/restaurant?view=reports", icon: BarChart3 },
      { label: "Ingredients & Recipes", href: "/restaurant?view=ingredients", icon: Layers },
      { label: "Packaged Item Stock", href: "/restaurant/packaged-items", icon: Package },
      { label: "Dining Tables", href: "/restaurant?view=tables", icon: Building2 },
      { label: "End Of Day Accounts", href: "/banking/cash-closing?tab=today", icon: ClipboardCheck, restaurantIntegration: true },
      { label: "Expenses", href: "/expenses", icon: Tag, restaurantIntegration: true },
      { label: "Accounting & Restaurant Ledger", href: "/accounting/restaurant-ledger", icon: Wallet, restaurantIntegration: true },
      { label: "Purchases & Suppliers", href: "/restaurant?view=ingredients", icon: Truck, restaurantIntegration: true },
      { label: "HRM & Payroll", href: "/hrm", icon: Users, restaurantIntegration: true },
      { label: "Assets", href: "/assets", icon: Package, restaurantIntegration: true },
      { label: "Fraud & Anomaly Detection", href: "/fraud", icon: ShieldAlert, restaurantIntegration: true },
      { label: "Communication", href: "/communication", icon: MessageSquare, restaurantIntegration: true },
      { label: "User Management", href: "/settings/organization", icon: Users2, restaurantIntegration: true },
      { label: "Restaurant Settings", href: "/settings", icon: Settings, restaurantIntegration: true },
    ],
  },
  {
    label: "POS", href: "/pos", icon: ShoppingCart, status: "live",
    children: [
      { label: "Register", href: "/pos", icon: ShoppingCart },
      { label: "List POS Sales", href: "/pos/list", icon: List },
    ],
  },
  {
    label: "Sales", href: "/sales", icon: Receipt, status: "live",
    children: [
      { label: "All Sales", href: "/sales/all", icon: List },
      { label: "New Sale", href: "/sales/new", icon: PlusCircle },
      { label: "Drafts & Quotations List", href: "/sales/drafts", icon: Clock3 },
    ],
  },
  {
    label: "Orders", href: "/orders", icon: Inbox, status: "live",
    children: [
      { label: "Order Tracker", href: "/orders?view=tracker", icon: List },
      { label: "Order List", href: "/orders?view=list", icon: List },
      { label: "Customer Order Settings", href: "/settings/customer-ordering", icon: Settings },
    ],
  },
  {
    label: "Purchases", href: "/purchases", icon: ShoppingBag, status: "live",
    children: [
      { label: "All Purchases", href: "/purchases", icon: List },
      { label: "Add Purchase", href: "/purchases/new", icon: PlusCircle },
      { label: "Suppliers", href: "/purchases/suppliers", icon: Truck },
      { label: "Purchase Returns", href: "/purchases/returns/new", icon: FileText },
    ],
  },
  {
    label: "Products", href: "/inventory", icon: Boxes, status: "live",
    children: [
      { label: "All Products", href: "/inventory", icon: List },
      { label: "Print Barcode Labels", href: "/inventory/barcode-labels", icon: Barcode },
      { label: "Product Categories", href: "/inventory/categories", icon: LayoutGrid },
      { label: "Inventory Intelligence", href: "/inventory/intelligence", icon: BarChart3 },
      { label: "Return Products Management", href: "/inventory/return-products", icon: PackageCheck },
      { label: "New Branch Return", href: "/inventory/return-products/new", icon: PlusCircle },
      { label: "Add Product", href: "/inventory/new", icon: PlusCircle },
      { label: "Import Products", href: "/inventory/import", icon: Upload },
      { label: "Price Management", href: "/inventory/prices", icon: DollarSign },
      { label: "Duplicate Review Center", href: "/inventory/duplicates", icon: ClipboardCheck },
    ],
  },
  {
    label: "Stock Transfer", href: "/inventory/transfers", icon: Truck, status: "live",
    children: [
      { label: "New Stock Transfer", href: "/inventory/transfers/new", icon: PlusCircle },
      { label: "Stock Transfer Details", href: "/inventory/transfers", icon: List },
      { label: "Branch Stock Request", href: "/inventory/stock-requests", icon: ClipboardEdit },
      { label: "Request History", href: "/inventory/stock-requests/history", icon: FileText },
    ],
  },
  {
    label: "Stock Adjustment", href: "/inventory/adjustments?mode=adjustment", icon: ClipboardEdit, status: "live",
    children: [
      { label: "Stock Adjustment", href: "/inventory/adjustments?mode=adjustment", icon: ClipboardEdit },
      { label: "Stock Taking", href: "/inventory/stock-taking", icon: Layers },
      { label: "Adjustment History", href: "/inventory/history", icon: FileText },
    ],
  },
  { label: "CRM", href: "/crm", icon: Contact, status: "live" },
  { label: "Route Sales", href: "/route-sales", icon: Route, status: "live" },
  {
    label: "Expenses", href: "/expenses", icon: Tag, status: "live",
    children: [
      { label: "List Expenses", href: "/expenses/list", icon: List },
      { label: "Add Expense", href: "/expenses/new", icon: PlusCircle },
      { label: "Expense Categories", href: "/expenses/categories", icon: LayoutGrid },
    ],
  },
  {
    label: "HRM & Payroll", href: "/hrm", icon: Users, status: "live",
    children: [
      { label: "Dashboard", href: "/hrm", icon: LayoutDashboard },
      { label: "Employees", href: "/hrm/employees", icon: Users2 },
      { label: "Shift Management & Scheduling", href: "/hrm/attendance/shifts", icon: Clock3 },
      { label: "Locations & Geofencing", href: "/hrm/attendance/locations", icon: Building2 },
      { label: "Attendance Corrections & Approvals", href: "/hrm/attendance/corrections", icon: ClipboardCheck },
      { label: "Attendance Reports & Analytics", href: "/hrm/attendance/reports", icon: BarChart3 },
      { label: "Break Management", href: "/hrm/attendance/breaks", icon: CalendarClock },
      { label: "Employee Attendance Calendar", href: "/hrm/attendance/calendar", icon: CalendarClock },
      { label: "Overtime Management", href: "/hrm/attendance/overtime", icon: Clock3 },
      { label: "Attendance Settings & Policies", href: "/hrm/attendance/settings", icon: Settings },
      { label: "Leave Management", href: "/hrm/leave", icon: ClipboardEdit },
      { label: "Payroll", href: "/hrm/payroll", icon: Wallet },
      { label: "Performance Reviews", href: "/hrm/performance-reviews", icon: Star },
      { label: "Departments", href: "/hrm/departments", icon: Building2 },
      { label: "Recruitment", href: "/hrm/recruitment", icon: UserPlus },
      { label: "Training & Development", href: "/hrm/training", icon: GraduationCap },
      { label: "Asset Assignment", href: "/hrm/asset-assignment", icon: PackageCheck },
      { label: "Discipline & Incidents", href: "/hrm/discipline", icon: ShieldAlert },
      { label: "Organization Chart", href: "/hrm/organization-chart", icon: Network },
      { label: "Reports & Analytics", href: "/hrm/reports", icon: BarChart3 },
    ],
  },
  {
    label: "Accounting", href: "/accounting", icon: Wallet, status: "live",
    children: [
      { label: "Overview", href: "/accounting?tab=overview", icon: LayoutDashboard },
      { label: "Restaurant General Ledger", href: "/accounting/restaurant-ledger", icon: Utensils },
      { label: "Chart of Accounts", href: "/accounting?tab=coa", icon: List },
      { label: "Journal Entries", href: "/accounting?tab=journal", icon: FileText },
      { label: "Bank Reconciliation", href: "/accounting?tab=reconciliation", icon: Landmark },
      { label: "Bank Accounts", href: "/banking", icon: Landmark },
      { label: "Customer Credit Management", href: "/accounting?tab=receivables", icon: Receipt },
      { label: "Accounts Payable", href: "/accounting?tab=payables", icon: ShoppingBag },
      { label: "Reports", href: "/accounting?tab=reports", icon: BarChart3 },
    ],
  },
  { label: "End Of Day Accounts", href: "/banking/cash-closing", icon: ClipboardCheck, status: "live" },
  { label: "Assets", href: "/assets", icon: Package, status: "live" },
  { label: "Projects", href: "/projects", icon: FolderKanban, status: "live" },
  {
    label: "Business Report", href: "/reports", icon: BarChart3, status: "live",
    children: [
      { label: "Business Report Overview", href: "/reports", icon: BarChart3 },
      { label: "Branch Performance", href: "/reports/branch-performance", icon: BarChart3 },
      { label: "Sales Forecasting", href: "/reports/forecasting", icon: TrendingUp },
    ],
  },
  { label: "Audit Center", href: "/audit", icon: ShieldCheck, status: "live" },
  { label: "Fraud & Anomaly Detection", href: "/fraud", icon: ShieldAlert, status: "live" },
  { label: "AI Assistant", href: "/ai", icon: Sparkles, status: "live" },
  {
    label: "Communication",
    href: "/customer-messaging",
    icon: MessageSquare,
    status: "live",
    children: [
      { label: "Customer Engagement", href: "/customer-messaging", icon: MessageSquare },
      { label: "Internal Communication", href: "/communication", icon: MessageSquare },
    ],
  },
  { label: "User Management", href: "/settings/organization", icon: Users2, status: "live" },
  { label: "Offline Center", href: "/offline", icon: WifiOff, status: "live" },
];

export const SETTINGS_CHILDREN: NavChild[] = [
  { label: "Overview", href: "/settings" },
  { label: "Company", href: "/settings/company" },
  { label: "Users", href: "/settings/organization" },
  { label: "Team", href: "/settings/team" },
  { label: "Locations", href: "/settings/locations" },
  { label: "Currencies", href: "/settings/currencies" },
  { label: "Customer Ordering", href: "/settings/customer-ordering" },
  { label: "Products & Access", href: "/settings/products", icon: PackageCheck, alwaysVisible: true },
];

// Feature Access keeps some business-facing names that differ from the
// navigation labels. Normalize those names before applying organization access.
export const FEATURE_ACCESS_MODULE_ALIASES: Record<string, string[]> = {
  Orders: ["Customer Ordering"],
  "User Management": ["Users"],
};

export function getCanonicalFeatureModule(module: string) {
  const separator = module.indexOf(":");
  const moduleName = separator === -1 ? module : module.slice(0, separator);
  const suffix = separator === -1 ? "" : module.slice(separator);
  const canonical = Object.entries(FEATURE_ACCESS_MODULE_ALIASES).find(([, aliases]) => aliases.includes(moduleName))?.[0] ?? moduleName;
  return `${canonical}${suffix}`;
}

export { ChevronLeft, ChevronRight, ChevronDown };
