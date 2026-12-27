const mongoose = require('mongoose');
const slugify = require('slugify');

const subcategorySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, unique: true },
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
  description: String,
  image: String,
  metaTitle: String,
  metaDescription: String,
  isActive: { type: Boolean, default: true },
  sortOrder: { type: Number, default: 0 }
}, { timestamps: true });

subcategorySchema.pre('save', function (next) {
  if (this.isModified('name')) this.slug = slugify(this.name, { lower: true, strict: true });
  if (!this.metaTitle) this.metaTitle = `${this.name} | MadhavDevineCreation`;
  if (!this.metaDescription) this.metaDescription = `Buy ${this.name} online at MadhavDevineCreation - Authentic Hindu Pooja Items`;
  next();
});

module.exports = mongoose.model('Subcategory', subcategorySchema);
