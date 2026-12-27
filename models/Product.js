const mongoose = require('mongoose');
const slugify = require('slugify');

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, unique: true },
  description: { type: String, required: true },
  shortDescription: String,
  price: { type: Number, required: true },
  discountPrice: Number,
  images: [String],
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
  subcategory: { type: mongoose.Schema.Types.ObjectId, ref: 'Subcategory' },
  stock: { type: Number, default: 0 },
  sku: { type: String, unique: true, sparse: true },
  tags: [String],
  isFeatured: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  metaTitle: String,
  metaDescription: String,
  metaKeywords: String,
  ratings: { average: { type: Number, default: 0 }, count: { type: Number, default: 0 } }
}, { timestamps: true });

productSchema.pre('save', function (next) {
  if (this.isModified('name')) this.slug = slugify(this.name, { lower: true, strict: true });
  if (!this.metaTitle) this.metaTitle = `Buy ${this.name} Online | MadhavDevineCreation`;
  if (!this.metaDescription) this.metaDescription = `${this.shortDescription || this.description.substring(0, 150)} - Shop at MadhavDevineCreation`;
  next();
});

module.exports = mongoose.model('Product', productSchema);
