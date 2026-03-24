function normalize(value, min, max) {
  if (max === min) return 0;
  return (value - min) / (max - min);
}

function getCategoryBoost(foodCategory, preferredCategory) {
  if (!preferredCategory) return 0;
  return foodCategory?.toLowerCase() === preferredCategory?.toLowerCase() ? 1 : 0;
}

function rankFoodsWithSimpleML(foods, options = {}) {
  if (!foods || foods.length === 0) return [];

  const preferredCategory = options.preferredCategory || "";
  const maxBudget = Number(options.maxBudget || 99999);

  const validFoods = foods.filter(food => Number(food.price) <= maxBudget);

  if (validFoods.length === 0) return [];

  const prices = validFoods.map(f => Number(f.price) || 0);
  const ratings = validFoods.map(f => Number(f.rating) || 0);

  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const minRating = Math.min(...ratings);
  const maxRating = Math.max(...ratings);

  const ranked = validFoods.map(food => {
    const ratingScore = normalize(Number(food.rating) || 0, minRating, maxRating);
    const priceScore = 1 - normalize(Number(food.price) || 0, minPrice, maxPrice);
    const categoryScore = getCategoryBoost(food.category, preferredCategory);

    const finalScore =
      (0.5 * ratingScore) +
      (0.3 * priceScore) +
      (0.2 * categoryScore);

    return {
      ...food,
      ml_score: Number(finalScore.toFixed(4))
    };
  });

  ranked.sort((a, b) => b.ml_score - a.ml_score);
  return ranked;
}

function renderRecommendedFoods(containerId, foods) {
  const container = document.getElementById(containerId);
  if (!container) return;

  container.innerHTML = "";

  if (!foods || foods.length === 0) {
    container.innerHTML = `<div class="empty-box">No recommendations found.</div>`;
    return;
  }

  foods.forEach(food => {
    const imageSrc = food.image && food.image.trim() !== "" ? food.image : "images/hero2.jpg";

    container.innerHTML += `
      <div class="food-card">
        <img src="${imageSrc}" alt="${food.name}">
        <div class="card-body">
          <h3>${food.name}</h3>
          <p>${food.description || "Recommended for you"}</p>
          <div class="meta-row">
            <span class="tag">${food.category || "Food"}</span>
            <span class="price">₹${food.price}</span>
          </div>
          <div class="meta-row">
            <span>${food.kitchen_name || "Kitchen"}</span>
            <span class="rating">⭐ ${food.rating || 0}</span>
          </div>
          <div class="meta-row">
            <span class="tag">ML Score: ${food.ml_score}</span>
          </div>
        </div>
      </div>
    `;
  });
}