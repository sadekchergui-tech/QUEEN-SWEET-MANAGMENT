export type Lang = 'ar' | 'fr';

type Dict = Record<string, { ar: string; fr: string }>;

const dict: Dict = {
  appName: { ar: 'ملكة الحلويات', fr: 'Reine des Gâteaux' },
  loading: { ar: 'جارٍ التحميل…', fr: 'Chargement…' },
  dashboard: { ar: 'لوحة التحكم', fr: 'Tableau de bord' },
  products: { ar: 'المنتجات', fr: 'Produits' },
  recipes: { ar: 'الوصفات', fr: 'Recettes' },
  materials: { ar: 'المواد الأولية', fr: 'Matières premières' },
  purchases: { ar: 'المشتريات', fr: 'Achats' },
  production: { ar: 'الإنتاج', fr: 'Production' },
  stock: { ar: 'مخزن الحلويات', fr: 'Stock des gâteaux' },
  sales: { ar: 'المبيعات', fr: 'Ventes' },
  customers: { ar: 'الزبائن والديون', fr: 'Clients & dettes' },
  employees: { ar: 'العمال', fr: 'Employés' },
  treasury: { ar: 'الخزينة', fr: 'Caisse' },
  reports: { ar: 'التقارير', fr: 'Rapports' },
  settings: { ar: 'الإعدادات والنسخ الاحتياطي', fr: 'Paramètres & sauvegarde' },

  // dashboard
  productsCount: { ar: 'عدد المنتجات', fr: 'Produits' },
  productionCount: { ar: 'عمليات الإنتاج', fr: 'Productions' },
  salesCount: { ar: 'عدد المبيعات', fr: 'Ventes' },
  customersCount: { ar: 'عدد الزبائن', fr: 'Clients' },
  employeesCount: { ar: 'عدد العمال', fr: 'Employés' },
  lowStockAlerts: { ar: 'تنبيهات نقص المخزون', fr: 'Alertes de stock' },
  debtAlerts: { ar: 'ديون مستحقة', fr: 'Dettes dues' },
  noAlerts: { ar: 'لا توجد تنبيهات حالياً', fr: 'Aucune alerte' },
  materialsLow: { ar: 'مواد أولية تحت الحد الأدنى', fr: 'Matières sous le minimum' },
  productsLow: { ar: 'منتجات تحت الحد الأدنى', fr: 'Produits sous le minimum' },
  openTreasury: { ar: 'فتح الخزينة', fr: 'Ouvrir la caisse' },

  // generic
  add: { ar: 'إضافة', fr: 'Ajouter' },
  edit: { ar: 'تعديل', fr: 'Modifier' },
  delete: { ar: 'حذف', fr: 'Supprimer' },
  save: { ar: 'حفظ', fr: 'Enregistrer' },
  cancel: { ar: 'إلغاء', fr: 'Annuler' },
  search: { ar: 'بحث…', fr: 'Rechercher…' },
  confirmDelete: { ar: 'هل أنت متأكد من الحذف؟', fr: 'Confirmer la suppression ?' },
  noData: { ar: 'لا توجد بيانات بعد', fr: 'Aucune donnée' },
  total: { ar: 'الإجمالي', fr: 'Total' },
  date: { ar: 'التاريخ', fr: 'Date' },
  time: { ar: 'التوقيت', fr: 'Heure' },
  notes: { ar: 'ملاحظات', fr: 'Notes' },
  actions: { ar: 'إجراءات', fr: 'Actions' },
  nameAr: { ar: 'الاسم بالعربية', fr: 'Nom (arabe)' },
  nameFr: { ar: 'الاسم بالفرنسية', fr: 'Nom (français)' },
  active: { ar: 'نشط', fr: 'Actif' },
  inactive: { ar: 'متوقف', fr: 'Inactif' },
  status: { ar: 'الحالة', fr: 'Statut' },
  optional: { ar: 'اختياري', fr: 'Facultatif' },
  qty: { ar: 'الكمية', fr: 'Quantité' },
  unit: { ar: 'وحدة القياس', fr: 'Unité' },
  price: { ar: 'سعر البيع بالجملة', fr: 'Prix de vente (gros)' },
  cost: { ar: 'تكلفة الإنتاج', fr: 'Coût de production' },
  margin: { ar: 'هامش الربح', fr: 'Marge' },
  minStock: { ar: 'الحد الأدنى للمخزون', fr: 'Stock minimum' },
  image: { ar: 'صورة المنتج', fr: 'Image du produit' },
  uploadImage: { ar: 'رفع صورة من الجهاز', fr: 'Télécharger une image' },
  uploading: { ar: 'جارٍ الرفع…', fr: 'Téléversement…' },
  logo: { ar: 'شعار الموقع', fr: 'Logo du site' },
  logoHint: { ar: 'يظهر الشعار بجانب اسم المؤسسة وفي الفواتير.', fr: 'Affiché à côté du nom et sur les factures.' },
  newCustomer: { ar: 'زبون جديد', fr: 'Nouveau client' },
  customerSaved: { ar: 'تم تسجيل الزبون', fr: 'Client enregistré' },

  // materials
  purchasePrice: { ar: 'سعر الشراء', fr: "Prix d'achat" },
  avgCost: { ar: 'متوسط تكلفة الوحدة', fr: 'Coût moyen unitaire' },
  supplier: { ar: 'المورد', fr: 'Fournisseur' },
  purchaseDate: { ar: 'تاريخ الشراء', fr: "Date d'achat" },
  expiry: { ar: 'تاريخ الصلاحية', fr: 'Date de péremption' },
  newPurchase: { ar: 'تسجيل شراء', fr: 'Nouvel achat' },
  purchaseAdded: { ar: 'تم تسجيل الشراء وإضافة الكمية للمخزون', fr: 'Achat enregistré, stock mis à jour' },

  // recipes
  recipe: { ar: 'الوصفة', fr: 'Recette' },
  recipeFor: { ar: 'وصفة المنتج', fr: 'Recette du produit' },
  yieldQty: { ar: 'الكمية الناتجة (عدد الوحدات)', fr: 'Rendement (unités)' },
  ingredients: { ar: 'المكونات', fr: 'Ingrédients' },
  addIngredient: { ar: 'إضافة مكون', fr: 'Ajouter un ingrédient' },
  recipeCost: { ar: 'التكلفة الإجمالية للوصفة', fr: 'Coût total de la recette' },
  unitCost: { ar: 'تكلفة الوحدة الواحدة', fr: 'Coût unitaire' },
  noRecipe: { ar: 'لا توجد وصفة لهذا المنتج بعد', fr: 'Aucune recette pour ce produit' },
  material: { ar: 'المادة', fr: 'Matière' },

  // production
  newProduction: { ar: 'تسجيل إنتاج', fr: 'Nouvelle production' },
  product: { ar: 'المنتج', fr: 'Produit' },
  productionQty: { ar: 'الكمية المصنعة', fr: 'Quantité produite' },
  materialsNeeded: { ar: 'المواد اللازمة', fr: 'Matériel nécessaire' },
  productionSaved: { ar: 'تمت إضافة الكمية إلى مخزن الحلويات الجاهزة', fr: 'Stock des gâteaux mis à jour' },
  noRecipeWarn: { ar: 'لا توجد وصفة لهذا المنتج — سيتم الإنتاج دون خصم مواد', fr: 'Aucune recette — production sans consommation de matières' },
  insufficient: { ar: 'الكمية غير كافية في المخزون', fr: 'Stock insuffisant' },
  productionLog: { ar: 'سجل الإنتاج', fr: 'Historique de production' },

  // stock
  finishedStock: { ar: 'مخزن الحلويات الجاهزة', fr: 'Stock des gâteaux prêts' },
  available: { ar: 'الكمية المتوفرة', fr: 'Disponible' },
  adjustStock: { ar: 'تعديل الكمية', fr: 'Ajuster le stock' },

  // sales
  newSale: { ar: 'مبيعة جديدة', fr: 'Nouvelle vente' },
  customer: { ar: 'الزبون', fr: 'Client' },
  walkIn: { ar: 'زبون عابر', fr: 'Client de passage' },
  paid: { ar: 'المدفوع', fr: 'Payé' },
  remaining: { ar: 'الباقي', fr: 'Reste' },
  recordPayment: { ar: 'تسجيل دفعة', fr: 'Enregistrer un paiement' },
  debt: { ar: 'الدين', fr: 'Dette' },
  salesItems: { ar: 'بنود المبيعة', fr: 'Articles' },

  // customers
  phone: { ar: 'الهاتف', fr: 'Téléphone' },
  address: { ar: 'العنوان', fr: 'Adresse' },
  totalDebt: { ar: 'إجمالي الديون', fr: 'Total des dettes' },
  payAll: { ar: 'تسديد كامل', fr: 'Tout payer' },

  // employees
  role: { ar: 'الوظيفة', fr: 'Poste' },
  salary: { ar: 'الأجر', fr: 'Salaire' },
  hiredDate: { ar: 'تاريخ التوظيف', fr: "Date d'embauche" },
  paySalary: { ar: 'دفع أجر', fr: 'Payer' },
  paymentsHistory: { ar: 'سجل الأجور', fr: 'Historique des paiements' },
  overtime: { ar: 'العمل الإضافي', fr: 'Heures supp.' },
  addOvertime: { ar: 'إضافة عمل إضافي', fr: 'Ajouter heures supp.' },
  overtimeHistory: { ar: 'سجل العمل الإضافي', fr: 'Historique heures supp.' },
  hours: { ar: 'ساعة', fr: 'h' },
  boxes: { ar: 'علبة', fr: 'boîtes' },
  hourlyRate: { ar: 'أجر العلبة', fr: 'Taux par boîte' },
  overtimeAmount: { ar: 'مبلغ العمل الإضافي', fr: 'Montant heures supp.' },
  totalEarned: { ar: 'الإجمالي المستحق', fr: 'Total dû' },
  paidTotal: { ar: 'المدفوع سابقاً', fr: 'Total payé' },
  remainingSalary: { ar: 'المتبقي', fr: 'Reste' },
  assignedWorker: { ar: 'العامل المسؤول', fr: 'Ouvrier assigné' },
  noWorker: { ar: 'بدون عامل', fr: 'Sans ouvrier' },
  attendance: { ar: 'الحضور', fr: 'Présence' },
  attendanceHistory: { ar: 'سجل الحضور', fr: 'Historique de présence' },
  autoAttendance: { ar: 'حضور تلقائي عند الإنتاج', fr: 'Présence auto à la production' },
  manualAttendance: { ar: 'تسجيل حضور يدوي', fr: 'Présence manuelle' },
  addAttendance: { ar: 'تسجيل حضور', fr: 'Enregistrer présence' },
  dailyWage: { ar: 'الأجر اليومي', fr: 'Salaire journalier' },

  // treasury
  balance: { ar: 'الرصيد الحالي', fr: 'Solde actuel' },
  income: { ar: 'الدخل', fr: 'Recettes' },
  expenses: { ar: 'المصروفات', fr: 'Dépenses' },
  addTx: { ar: 'إضافة حركة', fr: 'Ajouter une transaction' },
  in: { ar: 'دخل', fr: 'Entrée' },
  out: { ar: 'مصروف', fr: 'Sortie' },
  description: { ar: 'الوصف', fr: 'Description' },
  sale: { ar: 'مبيعة', fr: 'Vente' },
  purchase: { ar: 'شراء', fr: 'Achat' },
  salaryTx: { ar: 'أجر', fr: 'Salaire' },
  other: { ar: 'أخرى', fr: 'Autre' },

  // reports
  period: { ar: 'الفترة', fr: 'Période' },
  thisMonth: { ar: 'هذا الشهر', fr: 'Ce mois' },
  lastMonth: { ar: 'الشهر الماضي', fr: 'Mois dernier' },
  thisYear: { ar: 'هذه السنة', fr: 'Cette année' },
  all: { ar: 'الكل', fr: 'Tout' },
  netProfit: { ar: 'الربح الصافي', fr: 'Bénéfice net' },
  revenue: { ar: 'الإيرادات', fr: 'Chiffre d\'affaires' },
  topProducts: { ar: 'أفضل المنتجات', fr: 'Meilleurs produits' },
  salesReport: { ar: 'تقرير المبيعات', fr: 'Rapport des ventes' },
  productionReport: { ar: 'تقرير الإنتاج', fr: 'Rapport de production' },
  costReport: { ar: 'تكلفة الإنتاج', fr: 'Coût de production' },

  // settings
  lang: { ar: 'اللغة', fr: 'Langue' },
  businessName: { ar: 'اسم المؤسسة', fr: 'Nom de l\'établissement' },
  exportBackup: { ar: 'تصدير نسخة احتياطية', fr: 'Exporter la sauvegarde' },
  importBackup: { ar: 'استيراد نسخة احتياطية', fr: 'Importer la sauvegarde' },
  backupHint: { ar: 'يُنصح بتصدير نسخة احتياطية بشكل دوري. البيانات محفوظة محلياً على هذا الجهاز.', fr: 'Exportez régulièrement une sauvegarde. Les données sont stockées localement.' },
  resetData: { ar: 'حذف جميع البيانات', fr: 'Effacer toutes les données' },
  accessCodeTitle: { ar: 'رمز الدخول', fr: 'Code d\'accès' },
  resetWarn: { ar: 'سيتم حذف جميع البيانات نهائياً. هل أنت متأكد؟', fr: 'Toutes les données seront supprimées. Continuer ?' },
  backupDone: { ar: 'تم تصدير النسخة الاحتياطية', fr: 'Sauvegarde exportée' },
  importDone: { ar: 'تم استيراد البيانات بنجاح', fr: 'Données importées' },

  // units
  directSale: { ar: 'بيع مباشر', fr: 'Vente directe' },
  invoice: { ar: 'فاتورة', fr: 'Facture' },
  print: { ar: 'طباعة', fr: 'Imprimer' },
  format: { ar: 'مقاس الورق', fr: 'Format papier' },
  invoiceNum: { ar: 'رقم الفاتورة', fr: 'N° facture' },
  thanks: { ar: 'شكراً لزيارتكم', fr: 'Merci de votre visite' },
  unitPrice: { ar: 'سعر الوحدة', fr: 'Prix unitaire' },
  kg: { ar: 'كغ', fr: 'kg' },
  g: { ar: 'غ', fr: 'g' },
  l: { ar: 'لتر', fr: 'L' },
  ml: { ar: 'مل', fr: 'ml' },
  pc: { ar: 'قطعة', fr: 'pièce' },
  tray: { ar: 'صينية', fr: 'plateau' },
  box: { ar: 'علبة', fr: 'boîte' },

  // truck
  truck: { ar: 'الشاحنة', fr: 'Camion' },
  truckLog: { ar: 'رحلات الشاحنة', fr: 'Tournées du camion' },
  loadTruck: { ar: 'تحميل الشاحنة', fr: 'Charger le camion' },
  shipTruck: { ar: 'شحن (خروج)', fr: 'Départ (sortie)' },
  returnTruck: { ar: 'إرجاع (عودة)', fr: 'Retour' },
  truckOut: { ar: 'في الطريق', fr: 'En tournée' },
  truckReturned: { ar: 'أُرجعت', fr: 'Rentrée' },
  truckLoaded: { ar: 'تم التحميل وخصم الكميات من المخزن', fr: 'Chargé — stock déduit' },
  truckShipped: { ar: 'خرجت الشاحنة', fr: 'Camion parti' },
  truckReturnedDone: { ar: 'عادت الكميات غير المبيعة إلى المخزن', fr: 'Invendus retournés au stock' },
  sellFromTruck: { ar: 'بيع من الشاحنة', fr: 'Vendre depuis le camion' },
  onTruck: { ar: 'على الشاحنة', fr: 'Sur le camion' },
  soldFromTruck: { ar: 'المبيوع', fr: 'Vendu' },
  backToStock: { ar: 'المُرَجّع للمخزن', fr: 'Retourné au stock' },
  noTruckLoads: { ar: 'لا توجد رحلات تحميل بعد', fr: 'Aucun chargement' },
  loadNotes: { ar: 'ملاحظات الرحلة', fr: 'Notes du chargement' },
};

export function makeT(lang: Lang) {
  return (key: string): string => {
    const entry = dict[key];
    if (!entry) return key;
    return entry[lang];
  };
}

export const unitKeys: UnitKey[] = ['kg', 'g', 'l', 'ml', 'pc', 'tray', 'box'];
type UnitKey = 'kg' | 'g' | 'l' | 'ml' | 'pc' | 'tray' | 'box';
