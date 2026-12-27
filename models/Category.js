const mongoose = require('mongoose');
const slugify = require('slugify');

const categorySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, unique: true },
  description: String,
  image: String,
  metaTitle: String,
  metaDescription: String,
  isActive: { type: Boolean, default: true },
  sortOrder: { type: Number, default: 0 }
}, { timestamps: true });

categorySchema.pre('save', function (next) {
  if (this.isModified('name')) this.slug = slugify(this.name, { lower: true, strict: true });
  if (!this.metaTitle) this.metaTitle = `${this.name} | MadhavDevineCreation`;
  if (!this.metaDescription) this.metaDescription = `Shop ${this.name} at MadhavDevineCreation - Premium Pooja Items & LadduGopal Poshak`;
  next();
});

module.exports = mongoose.model('Category', categorySchema);
