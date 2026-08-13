import dotenv from 'dotenv';
import { connectDB } from '../config/db.js';
import { DEFAULT_ADMIN_EMAIL, DEFAULT_ADMIN_PASSWORD } from '../config/defaultAdmin.js';
import User from '../models/User.js';
import Product from '../models/Product.js';
import { Category } from '../models/index.js';

dotenv.config();
await connectDB();

const CATEGORIES = [
  { name: 'Herbal Medicines', description: 'Authentic Ayurvedic formulations for daily health', sortOrder: 1 },
  { name: 'Immunity Boosters', description: 'Strengthen your natural defenses', sortOrder: 2 },
  { name: 'Hair Care', description: 'Natural hair care with traditional herbs', sortOrder: 3 },
  { name: 'Skin Care', description: 'Ayurvedic skincare for glowing skin', sortOrder: 4 },
  { name: 'Weight Management', description: 'Ayurvedic support for healthy weight', sortOrder: 5 },
  { name: 'Digestive Care', description: 'Balance gut health naturally', sortOrder: 6 },
  { name: "Women's Health", description: 'Holistic wellness for women', sortOrder: 7 },
  { name: "Men's Health", description: 'Vitality supplements for men', sortOrder: 8 },
  { name: "Children's Health", description: 'Safe Ayurvedic care for children', sortOrder: 9 },
];

// Inline slug generator - no dependency on pre-save hook
const makeSlug = (name) =>
  name.toLowerCase().trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

const seed = async () => {
  try {
    console.log('🌱 Seeding database...');

    // Drop indexes that might cause issues, then recreate
    try {
      await Category.collection.dropIndex('slug_1');
      console.log('   Dropped old slug index');
    } catch (_) { /* index may not exist yet */ }

    // Clear existing data
    await Promise.all([
      Category.deleteMany({}),
      Product.deleteMany({}),
    ]);

    // Recreate indexes fresh
    await Category.syncIndexes();
    await Product.syncIndexes();

    // Create admin user
    const existingAdmin = await User.findOne({ email: DEFAULT_ADMIN_EMAIL });
    if (!existingAdmin) {
      await User.create({
        name: 'Admin User',
        email: DEFAULT_ADMIN_EMAIL,
        password: DEFAULT_ADMIN_PASSWORD,
        role: 'admin',
        isEmailVerified: true,
      });
      console.log(`✅ Admin created: ${DEFAULT_ADMIN_EMAIL} / ${DEFAULT_ADMIN_PASSWORD}`);
    } else {
      console.log('✅ Admin already exists');
    }

    // Create categories one by one (triggers pre-save slug hook)
    const catMap = {};
    for (const cat of CATEGORIES) {
      const created = await Category.create({
        ...cat,
        slug: makeSlug(cat.name), // explicit slug so no null
      });
      catMap[cat.name] = created._id;
      console.log(`   Category: ${created.name}`);
    }
    console.log(`✅ ${CATEGORIES.length} categories created`);

    // Sample products
    const PRODUCTS = [
      {
        name: 'Ashwagandha Root Powder',
        slug: 'ashwagandha-root-powder',
        shortDescription: 'Premium adaptogen for stress relief and vitality',
        description: 'Pure Ashwagandha (Withania somnifera) root powder sourced from Rajasthan. Known as the King of Ayurvedic Herbs, Ashwagandha is a powerful adaptogen that helps your body manage stress, boosts energy levels, and supports overall vitality.',
        price: 599, discountPrice: 449,
        category: catMap['Immunity Boosters'],
        stock: 150, isFeatured: true, isBestSeller: true,
        images: [{ url: 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=400', publicId: 'sample_ashwagandha' }],
        benefits: ['Reduces stress and anxiety', 'Boosts energy and stamina', 'Improves sleep quality', 'Enhances cognitive function'],
        ingredients: [{ name: 'Ashwagandha Root (Withania somnifera)', description: '100% pure, organically grown' }],
        usageInstructions: 'Mix 1 teaspoon in warm milk or water. Add honey if desired. Take once or twice daily.',
        ratings: { average: 4.8, count: 234 },
        status: 'active',
      },
      {
        name: 'Triphala Churna',
        slug: 'triphala-churna',
        shortDescription: 'Ancient digestive tonic with 3 powerful fruits',
        description: 'Classical Ayurvedic formulation combining Amalaki, Bibhitaki, and Haritaki. Gently cleanses the digestive tract while nourishing all body tissues.',
        price: 399, discountPrice: 299,
        category: catMap['Digestive Care'],
        stock: 200, isFeatured: true, isBestSeller: true,
        images: [{ url: 'https://images.unsplash.com/photo-1567593810070-7a3d471af022?w=400', publicId: 'sample_triphala' }],
        benefits: ['Gentle digestive cleanser', 'Rich in antioxidants', 'Supports regular bowel movements', 'Detoxifies the body'],
        ingredients: [
          { name: 'Amalaki (Amla)', description: 'Rich in Vitamin C' },
          { name: 'Bibhitaki', description: 'Respiratory support' },
          { name: 'Haritaki', description: 'Digestive tonic' },
        ],
        usageInstructions: 'Take 1-2 teaspoons with warm water before bedtime.',
        ratings: { average: 4.7, count: 189 },
        status: 'active',
      },
      {
        name: 'Bhringraj Hair Oil',
        slug: 'bhringraj-hair-oil',
        shortDescription: 'Traditional hair growth oil with 12 Ayurvedic herbs',
        description: 'Classical Ayurvedic preparation made with fresh Bhringraj leaf juice in sesame oil base. Nourishes hair follicles, stimulates growth, and prevents premature graying.',
        price: 499, discountPrice: 0,
        category: catMap['Hair Care'],
        stock: 80, isFeatured: true,
        images: [{ url: 'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=400', publicId: 'sample_bhringraj' }],
        benefits: ['Promotes hair growth', 'Reduces hair fall', 'Prevents premature graying', 'Deep conditions scalp'],
        ingredients: [
          { name: 'Bhringraj (Eclipta alba)', description: 'Primary hair growth herb' },
          { name: 'Sesame Oil', description: 'Nourishing base oil' },
          { name: 'Brahmi', description: 'Strengthens hair shaft' },
        ],
        usageInstructions: 'Warm slightly. Apply to scalp and hair, massage 5-10 min. Leave 1 hour or overnight. Wash with mild shampoo.',
        ratings: { average: 4.6, count: 156 },
        status: 'active',
      },
      {
        name: 'Kumkumadi Tailam',
        slug: 'kumkumadi-tailam',
        shortDescription: 'Luxury saffron face oil for radiant skin',
        description: 'Prized Ayurvedic formulation with saffron and 16 precious herbs in pure sesame oil. Brightens skin, reduces blemishes, and imparts natural radiance.',
        price: 1299, discountPrice: 999,
        category: catMap['Skin Care'],
        stock: 45, isFeatured: true, isBestSeller: true,
        images: [{ url: 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=400', publicId: 'sample_kumkumadi' }],
        benefits: ['Brightens skin complexion', 'Reduces dark spots', 'Anti-aging properties', 'Deep moisturizing'],
        ingredients: [
          { name: 'Kumkuma (Saffron)', description: 'Premium quality brightening' },
          { name: 'Chandana (Sandalwood)', description: 'Cooling, anti-inflammatory' },
        ],
        usageInstructions: 'Apply 2-3 drops to clean face. Massage gently. Use nightly.',
        ratings: { average: 4.9, count: 312 },
        status: 'active',
      },
      {
        name: 'Guduchi Giloy Tablets',
        slug: 'guduchi-giloy-tablets',
        shortDescription: 'The divine nectar herb for immunity',
        description: 'Guduchi (Tinospora cordifolia) called Amrita in Ayurveda is one of the most potent immunomodulatory herbs. Made from fresh stem extract with standardized active compounds.',
        price: 449, discountPrice: 349,
        category: catMap['Immunity Boosters'],
        stock: 175, isBestSeller: true,
        images: [{ url: 'https://images.unsplash.com/photo-1471864190281-a93a3070b6de?w=400', publicId: 'sample_guduchi' }],
        benefits: ['Powerful immune booster', 'Anti-inflammatory', 'Liver protective', 'Reduces fever naturally'],
        ingredients: [{ name: 'Guduchi Stem Extract', description: 'Standardized to 5% bitter principles' }],
        usageInstructions: 'Take 1-2 tablets twice daily with warm water after meals.',
        ratings: { average: 4.7, count: 203 },
        status: 'active',
      },
      {
        name: 'Shatavari Women Wellness',
        slug: 'shatavari-women-wellness',
        shortDescription: "The queen of herbs for women's health",
        description: 'Shatavari (Asparagus racemosus) supports hormonal balance, reproductive health, and menopausal transition with gentle, nourishing energy.',
        price: 699, discountPrice: 549,
        category: catMap["Women's Health"],
        stock: 95, isFeatured: true,
        images: [{ url: 'https://images.unsplash.com/photo-1628771065518-0d82f1938462?w=400', publicId: 'sample_shatavari' }],
        benefits: ['Hormonal balance support', 'Enhances lactation', 'Menstrual health', 'Reproductive wellness'],
        ingredients: [{ name: 'Shatavari Root (Asparagus racemosus)', description: 'Standardized extract' }],
        usageInstructions: 'Take 1 teaspoon with warm milk twice daily.',
        ratings: { average: 4.8, count: 178 },
        status: 'active',
      },
      {
        name: 'Medohar Guggul',
        slug: 'medohar-guggul',
        shortDescription: 'Classical weight management formula',
        description: 'Time-tested Ayurvedic formulation with purified Guggul, Triphala and Trikatu supporting healthy metabolism and weight management.',
        price: 549, discountPrice: 429,
        category: catMap['Weight Management'],
        stock: 120,
        images: [{ url: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400', publicId: 'sample_medohar' }],
        benefits: ['Healthy metabolism', 'Reduces fat accumulation', 'Cholesterol management', 'Improves digestion'],
        ingredients: [
          { name: 'Shuddha Guggul', description: 'Purified Guggul resin' },
          { name: 'Triphala', description: 'Three-fruit digestive tonic' },
        ],
        usageInstructions: 'Take 2 tablets twice daily with warm water 30 min before meals.',
        ratings: { average: 4.5, count: 134 },
        status: 'active',
      },
      {
        name: 'Brahmi Memory Booster',
        slug: 'brahmi-memory-booster',
        shortDescription: 'Ancient brain tonic for sharp memory',
        description: 'Brahmi (Bacopa monnieri) standardized to 20% bacosides for cognitive enhancement, memory improvement, and stress reduction.',
        price: 599, discountPrice: 479,
        category: catMap['Herbal Medicines'],
        stock: 110, isBestSeller: true,
        images: [{ url: 'https://images.unsplash.com/photo-1550572017-edd951b55104?w=400', publicId: 'sample_brahmi' }],
        benefits: ['Enhances memory and learning', 'Reduces anxiety', 'Improves focus', 'Neuroprotective'],
        ingredients: [{ name: 'Brahmi (Bacopa monnieri)', description: 'Standardized to 20% bacosides' }],
        usageInstructions: 'Take 1 capsule twice daily with meals.',
        ratings: { average: 4.6, count: 167 },
        status: 'active',
      },
    ];

    // Create products one by one (triggers pre-save hook for slug)
    for (const p of PRODUCTS) {
      await Product.create(p);
      console.log(`   Product: ${p.name}`);
    }
    console.log(`✅ ${PRODUCTS.length} products created`);

    console.log('\n🌿 Seeding complete!');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`  Admin Email:    ${DEFAULT_ADMIN_EMAIL}`);
    console.log(`  Admin Password: ${DEFAULT_ADMIN_PASSWORD}`);
    console.log('  Admin Panel:    http://localhost:5173/admin');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding failed:', err.message);
    process.exit(1);
  }
};

seed();
