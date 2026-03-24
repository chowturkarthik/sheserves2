async function register() {
  const email = document.getElementById("email")?.value;
  const password = document.getElementById("password")?.value;
  const role = document.getElementById("role")?.value;

  if (!email || !password || !role) {
    alert("Please fill all fields");
    return;
  }

  const { error } = await supabaseClient.auth.signUp({ email, password });
  if (error) return alert(error.message);

  const { error: dbError } = await supabaseClient.from("users").insert([{ email, role }]);
  if (dbError) return alert(dbError.message);

  alert("Registered successfully");
  window.location.href = "login.html";
}

async function login() {
  const email = document.getElementById("email")?.value;
  const password = document.getElementById("password")?.value;

  if (!email || !password) {
    alert("Please enter email and password");
    return;
  }

  const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
  if (error) return alert(error.message);

  localStorage.setItem("loggedInEmail", email);

  const { data, error: roleError } = await supabaseClient
    .from("users")
    .select("role")
    .eq("email", email)
    .single();

  if (roleError) return alert(roleError.message);

  localStorage.setItem("loggedInRole", data.role);

  if (data.role === "provider") {
    window.location.href = "provider-dashboard.html";
  } else {
    window.location.href = "customer-dashboard.html";
  }
}

async function logout() {
  await supabaseClient.auth.signOut();
  localStorage.removeItem("loggedInEmail");
  localStorage.removeItem("loggedInRole");
  localStorage.removeItem("editFoodId");
  window.location.href = "index.html";
}

async function checkProviderAccess() {
  const email = localStorage.getItem("loggedInEmail");
  const role = localStorage.getItem("loggedInRole");

  if (!email || role !== "provider") {
    alert("Only providers can access this page");
    window.location.href = "login.html";
    return false;
  }
  return true;
}

async function initRegisterKitchenPage() {
  const allowed = await checkProviderAccess();
  if (!allowed) return;
  await loadProviderKitchenForm();
}

async function loadProviderKitchenForm() {
  const email = localStorage.getItem("loggedInEmail");
  if (!email) return;

  const ownerBox = document.getElementById("ownerEmail");
  if (ownerBox) ownerBox.value = email;

  const { data, error } = await supabaseClient
    .from("kitchens")
    .select("*")
    .eq("owner_email", email)
    .maybeSingle();

  if (error) {
    console.log(error.message);
    return;
  }

  if (data) {
    document.getElementById("kitchenId").value = data.id || "";
    document.getElementById("kitchenName").value = data.kitchen_name || "";
    document.getElementById("kitchenLocation").value = data.location || "";
    document.getElementById("cuisineType").value = data.cuisine_type || "";
    document.getElementById("kitchenRating").value = data.rating || "";
    document.getElementById("kitchenImage").value = data.image || "";

    const title = document.getElementById("kitchenFormTitle");
    const btn = document.getElementById("kitchenSubmitBtn");
    if (title) title.innerText = "Edit Your Kitchen";
    if (btn) btn.innerText = "Update Kitchen";
  }
}

async function saveOrUpdateKitchen() {
  const email = localStorage.getItem("loggedInEmail");
  const role = localStorage.getItem("loggedInRole");

  if (role !== "provider") {
    alert("Only providers can register kitchens");
    return;
  }

  const kitchenId = document.getElementById("kitchenId")?.value;
  const ownerEmail = document.getElementById("ownerEmail")?.value;
  const kitchenName = document.getElementById("kitchenName")?.value;
  const location = document.getElementById("kitchenLocation")?.value;
  const cuisineType = document.getElementById("cuisineType")?.value;
  const rating = document.getElementById("kitchenRating")?.value;
  const image = document.getElementById("kitchenImage")?.value;

  if (!ownerEmail || !kitchenName || !location || !cuisineType || !rating) {
    alert("Please fill all kitchen fields");
    return;
  }

  if (email !== ownerEmail) {
    alert("You can only manage your own kitchen");
    return;
  }

  if (kitchenId) {
    const { error } = await supabaseClient
      .from("kitchens")
      .update({
        kitchen_name: kitchenName,
        location,
        cuisine_type: cuisineType,
        rating,
        image
      })
      .eq("id", kitchenId)
      .eq("owner_email", email);

    if (error) return alert(error.message);

    alert("Kitchen updated successfully");
    window.location.href = "provider-dashboard.html";
    return;
  }

  const { data: existingKitchen, error: existingError } = await supabaseClient
    .from("kitchens")
    .select("id")
    .eq("owner_email", email)
    .maybeSingle();

  if (existingError) return alert(existingError.message);

  if (existingKitchen) {
    alert("You already registered one kitchen. You can edit it only.");
    await loadProviderKitchenForm();
    return;
  }

  const { error } = await supabaseClient.from("kitchens").insert([{
    owner_email: ownerEmail,
    kitchen_name: kitchenName,
    location,
    cuisine_type: cuisineType,
    rating,
    image
  }]);

  if (error) return alert(error.message);

  alert("Kitchen registered successfully");
  window.location.href = "provider-dashboard.html";
}

async function clearKitchenImage() {
  const email = localStorage.getItem("loggedInEmail");
  const kitchenId = document.getElementById("kitchenId")?.value;

  if (!kitchenId) {
    document.getElementById("kitchenImage").value = "";
    return;
  }

  const { error } = await supabaseClient
    .from("kitchens")
    .update({ image: "" })
    .eq("id", kitchenId)
    .eq("owner_email", email);

  if (error) return alert(error.message);

  document.getElementById("kitchenImage").value = "";
  alert("Kitchen image removed successfully");
}

async function loadMyKitchens() {
  const email = localStorage.getItem("loggedInEmail");
  const list = document.getElementById("myKitchenList");
  if (!list) return;

  const { data, error } = await supabaseClient
    .from("kitchens")
    .select("*")
    .eq("owner_email", email)
    .order("created_at", { ascending: false });

  if (error) {
    console.log(error.message);
    return;
  }

  list.innerHTML = "";

  if (!data || data.length === 0) {
    list.innerHTML = `<div class="empty-box">No kitchen registered yet.</div>`;
    return;
  }

  data.forEach(kitchen => {
    const imageSrc = kitchen.image && kitchen.image.trim() !== "" ? kitchen.image : "images/hero1.jpg";

    list.innerHTML += `
      <div class="kitchen-card">
        <img src="${imageSrc}" alt="${kitchen.kitchen_name}">
        <div class="card-body">
          <h3>${kitchen.kitchen_name}</h3>
          <p>📍 ${kitchen.location}</p>
          <p class="rating">⭐ ${kitchen.rating}</p>
          <span class="tag">${kitchen.cuisine_type}</span>
          <div class="card-actions two-btns">
            <a href="register-kitchen.html" class="btn small-action-btn">Edit Kitchen</a>
          </div>
        </div>
      </div>
    `;
  });
}

async function loadMyKitchenDropdown() {
  const allowed = await checkProviderAccess();
  if (!allowed) return;

  const email = localStorage.getItem("loggedInEmail");
  const dropdown = document.getElementById("foodKitchenSelect");
  if (!dropdown) return;

  const { data, error } = await supabaseClient
    .from("kitchens")
    .select("id, kitchen_name")
    .eq("owner_email", email)
    .order("kitchen_name", { ascending: true });

  if (error) {
    console.log(error.message);
    return;
  }

  dropdown.innerHTML = `<option value="">Select Your Kitchen</option>`;

  if (!data || data.length === 0) {
    alert("Please register your kitchen first");
    window.location.href = "register-kitchen.html";
    return;
  }

  data.forEach(kitchen => {
    dropdown.innerHTML += `<option value="${kitchen.id}" data-name="${kitchen.kitchen_name}">${kitchen.kitchen_name}</option>`;
  });

  if (data.length === 1) {
    dropdown.value = data[0].id;
    document.getElementById("foodKitchenName").value = data[0].kitchen_name;
  }

  await loadFoodForEditIfNeeded();
}

function setKitchenNameFromDropdown() {
  const dropdown = document.getElementById("foodKitchenSelect");
  const selected = dropdown.options[dropdown.selectedIndex];
  document.getElementById("foodKitchenName").value = selected?.getAttribute("data-name") || "";
}

async function addFood() {
  const role = localStorage.getItem("loggedInRole");
  if (role !== "provider") {
    alert("Only providers can add food");
    return;
  }

  const editFoodId = localStorage.getItem("editFoodId");
  const kitchen_id = document.getElementById("foodKitchenSelect")?.value;
  const kitchen_name = document.getElementById("foodKitchenName")?.value;
  const name = document.getElementById("foodName")?.value;
  const category = document.getElementById("foodCategory")?.value;
  const price = document.getElementById("foodPrice")?.value;
  const rating = document.getElementById("foodRating")?.value;
  const image = document.getElementById("foodImage")?.value;
  const description = document.getElementById("foodDescription")?.value;

  if (!kitchen_id || !kitchen_name || !name || !category || !price || !rating || !image || !description) {
    alert("Please fill all food fields");
    return;
  }

  if (editFoodId) {
    const { error } = await supabaseClient
      .from("foods")
      .update({
        kitchen_id,
        kitchen_name,
        name,
        category,
        price,
        rating,
        image,
        description,
        available: true
      })
      .eq("id", editFoodId);

    if (error) return alert(error.message);

    localStorage.removeItem("editFoodId");
    alert("Food updated successfully");
    window.location.href = "provider-dashboard.html";
    return;
  }

  const { error } = await supabaseClient.from("foods").insert([{
    kitchen_id,
    kitchen_name,
    name,
    category,
    price,
    rating,
    image,
    description,
    available: true
  }]);

  if (error) return alert(error.message);

  alert("Food added successfully");
  window.location.href = "provider-dashboard.html";
}

async function loadFoodForEditIfNeeded() {
  const editFoodId = localStorage.getItem("editFoodId");
  if (!editFoodId) return;

  const { data, error } = await supabaseClient
    .from("foods")
    .select("*")
    .eq("id", editFoodId)
    .single();

  if (error) {
    console.log(error.message);
    return;
  }

  document.getElementById("foodKitchenSelect").value = data.kitchen_id || "";
  document.getElementById("foodKitchenName").value = data.kitchen_name || "";
  document.getElementById("foodName").value = data.name || "";
  document.getElementById("foodCategory").value = data.category || "";
  document.getElementById("foodPrice").value = data.price || "";
  document.getElementById("foodRating").value = data.rating || "";
  document.getElementById("foodImage").value = data.image || "";
  document.getElementById("foodDescription").value = data.description || "";

  const btn = document.querySelector("button[onclick='addFood()']");
  if (btn) btn.innerText = "Update Food";
}

function editFood(foodId) {
  localStorage.setItem("editFoodId", foodId);
  window.location.href = "add-food.html";
}

async function deleteFood(foodId) {
  const ok = confirm("Are you sure you want to delete this food item?");
  if (!ok) return;

  const { error } = await supabaseClient.from("foods").delete().eq("id", foodId);
  if (error) return alert(error.message);

  alert("Food deleted successfully");
  await loadMyFoods();
}

async function loadMyFoods() {
  const email = localStorage.getItem("loggedInEmail");
  const list = document.getElementById("myFoodList");
  if (!list) return;

  const { data: kitchens, error: kitchenError } = await supabaseClient
    .from("kitchens")
    .select("id")
    .eq("owner_email", email);

  if (kitchenError) {
    console.log(kitchenError.message);
    return;
  }

  const ids = (kitchens || []).map(k => k.id);
  list.innerHTML = "";

  if (ids.length === 0) {
    list.innerHTML = `<div class="empty-box">No food items added yet.</div>`;
    return;
  }

  const { data: foods, error } = await supabaseClient
    .from("foods")
    .select("*")
    .in("kitchen_id", ids)
    .order("created_at", { ascending: false });

  if (error) {
    console.log(error.message);
    return;
  }

  if (!foods || foods.length === 0) {
    list.innerHTML = `<div class="empty-box">No food items added yet.</div>`;
    return;
  }

  foods.forEach(food => {
    const imageSrc = food.image && food.image.trim() !== "" ? food.image : "images/hero2.jpg";

    list.innerHTML += `
      <div class="food-card">
        <img src="${imageSrc}" alt="${food.name}">
        <div class="card-body">
          <h3>${food.name}</h3>
          <p>${food.description}</p>
          <div class="meta-row">
            <span class="tag">${food.category}</span>
            <span class="price">₹${food.price}</span>
          </div>
          <div class="meta-row">
            <span>${food.kitchen_name}</span>
            <span class="rating">⭐ ${food.rating}</span>
          </div>
          <div class="card-actions two-btns">
            <button class="btn small-action-btn" onclick="editFood('${food.id}')">Edit Food</button>
            <button class="btn danger-btn small-action-btn" onclick="deleteFood('${food.id}')">Delete Food</button>
          </div>
        </div>
      </div>
    `;
  });
}

async function seedSampleFoodsForMyKitchen() {
  const email = localStorage.getItem("loggedInEmail");
  const role = localStorage.getItem("loggedInRole");

  if (role !== "provider") {
    alert("Only providers can add sample foods");
    return;
  }

  const { data: kitchen, error: kitchenError } = await supabaseClient
    .from("kitchens")
    .select("id, kitchen_name")
    .eq("owner_email", email)
    .maybeSingle();

  if (kitchenError) return alert(kitchenError.message);
  if (!kitchen) {
    alert("Register your kitchen first");
    window.location.href = "register-kitchen.html";
    return;
  }

  const sampleFoods = [
    { name: "Tomato Rice", category: "Rice", price: 70, rating: 4.5, description: "Tangy tomato rice with traditional spices." },
    { name: "Lemon Rice", category: "Rice", price: 60, rating: 4.4, description: "Refreshing lemon rice with peanuts and curry leaves." },
    { name: "Veg Biryani", category: "Rice", price: 120, rating: 4.7, description: "Aromatic biryani loaded with vegetables." },
    { name: "Paneer Curry", category: "Curry", price: 140, rating: 4.6, description: "Rich paneer curry with creamy masala gravy." },
    { name: "Chicken Curry", category: "Curry", price: 180, rating: 4.8, description: "Spicy home-style chicken curry." },
    { name: "Mutton Curry", category: "Curry", price: 240, rating: 4.9, description: "Slow-cooked mutton curry with village spices." },
    { name: "Curd Rice", category: "Rice", price: 50, rating: 4.3, description: "Cooling curd rice with tempering." },
    { name: "Sambar Rice", category: "Rice", price: 80, rating: 4.4, description: "Comforting sambar rice with vegetables." },
    { name: "Veg Meals", category: "Meals", price: 110, rating: 4.7, description: "Complete veg meals with curry, dal and rice." },
    { name: "Palak Paneer", category: "Curry", price: 150, rating: 4.6, description: "Creamy spinach curry with paneer cubes." },
    { name: "Pongal", category: "Breakfast", price: 55, rating: 4.2, description: "Soft pongal with pepper and ghee." },
    { name: "Poori Curry", category: "Breakfast", price: 65, rating: 4.3, description: "Puffy pooris served with potato curry." },
    { name: "Fish Curry", category: "Curry", price: 190, rating: 4.7, description: "Traditional fish curry with tamarind base." },
    { name: "Fried Rice", category: "Rice", price: 100, rating: 4.1, description: "Indo-Chinese style veg fried rice." },
    { name: "Mushroom Curry", category: "Curry", price: 145, rating: 4.5, description: "Flavorful mushroom masala curry." }
  ];

  const rows = sampleFoods.map(food => ({
    kitchen_id: kitchen.id,
    kitchen_name: kitchen.kitchen_name,
    name: food.name,
    category: food.category,
    price: food.price,
    rating: food.rating,
    image: `images/${food.name}.jpg`,
    description: food.description,
    available: true
  }));

  const { error } = await supabaseClient.from("foods").insert(rows);
  if (error) return alert(error.message);

  alert("15 sample food items added successfully");
  await loadMyFoods();
}

async function initProviderDashboard() {
  const allowed = await checkProviderAccess();
  if (!allowed) return;

  await loadMyKitchens();
  await loadMyFoods();
}

async function initCustomerDashboard() {
  await loadAllKitchens();
  await loadAllFoods();
}

async function loadAllKitchens() {
  const { data, error } = await supabaseClient
    .from("kitchens")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.log(error.message);
    return;
  }

  const kitchenList = document.getElementById("kitchenList");
  const providerList = document.getElementById("providerList");

  if (kitchenList) {
    kitchenList.innerHTML = "";
    data.forEach(kitchen => {
      const imageSrc = kitchen.image && kitchen.image.trim() !== "" ? kitchen.image : "images/hero1.jpg";

      kitchenList.innerHTML += `
        <div class="kitchen-card">
          <img src="${imageSrc}" alt="${kitchen.kitchen_name}">
          <div class="card-body">
            <h3>${kitchen.kitchen_name}</h3>
            <p>📍 ${kitchen.location}</p>
            <p class="rating">⭐ ${kitchen.rating}</p>
            <span class="tag">${kitchen.cuisine_type}</span>
            <div class="card-actions">
              <button class="btn small-action-btn" onclick="goToProviderDetails('${kitchen.id}')">View Details</button>
            </div>
          </div>
        </div>
      `;
    });
  }

  if (providerList) {
    providerList.innerHTML = "";
    data.forEach(kitchen => {
      const imageSrc = kitchen.image && kitchen.image.trim() !== "" ? kitchen.image : "images/hero1.jpg";

      providerList.innerHTML += `
        <div class="kitchen-card">
          <img src="${imageSrc}" alt="${kitchen.kitchen_name}">
          <div class="card-body">
            <h3>${kitchen.kitchen_name}</h3>
            <p>📍 ${kitchen.location}</p>
            <p class="rating">⭐ ${kitchen.rating}</p>
            <span class="tag">${kitchen.cuisine_type}</span>
            <div class="card-actions">
              <button class="btn small-action-btn" onclick="goToProviderDetails('${kitchen.id}')">View Details</button>
            </div>
          </div>
        </div>
      `;
    });
  }
}

function goToProviderDetails(kitchenId) {
  window.location.href = `provider-details.html?id=${kitchenId}`;
}

async function loadAllFoods() {
  const { data, error } = await supabaseClient
    .from("foods")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.log(error.message);
    return;
  }

  const list = document.getElementById("foodList");
  if (!list) return;

  list.innerHTML = "";
  data.forEach(food => {
    const imageSrc = food.image && food.image.trim() !== "" ? food.image : "images/hero2.jpg";

    list.innerHTML += `
      <div class="food-card">
        <img src="${imageSrc}" alt="${food.name}">
        <div class="card-body">
          <h3>${food.name}</h3>
          <p>${food.description}</p>
          <div class="meta-row">
            <span class="tag">${food.category}</span>
            <span class="price">₹${food.price}</span>
          </div>
          <div class="meta-row">
            <span>${food.kitchen_name}</span>
            <span class="rating">⭐ ${food.rating}</span>
          </div>
        </div>
      </div>
    `;
  });
}

function getKitchenIdFromURL() {
  const params = new URLSearchParams(window.location.search);
  return params.get("id");
}

async function loadProviderDetailsPage() {
  const kitchenId = getKitchenIdFromURL();
  if (!kitchenId) return;

  const { data: kitchen, error: kitchenError } = await supabaseClient
    .from("kitchens")
    .select("*")
    .eq("id", kitchenId)
    .single();

  if (kitchenError) {
    console.log(kitchenError.message);
    return;
  }

  const title = document.getElementById("providerTitle");
  const detailsBox = document.getElementById("providerDetailsBox");

  if (title) title.innerText = kitchen.kitchen_name;

  const kitchenImage = kitchen.image && kitchen.image.trim() !== "" ? kitchen.image : "images/hero1.jpg";

  if (detailsBox) {
    detailsBox.innerHTML = `
      <div class="provider-detail-card">
        <img src="${kitchenImage}" alt="${kitchen.kitchen_name}">
        <div class="provider-detail-content">
          <h2>${kitchen.kitchen_name}</h2>
          <p><strong>Location:</strong> ${kitchen.location}</p>
          <p><strong>Cuisine:</strong> ${kitchen.cuisine_type}</p>
          <p class="rating"><strong>Rating:</strong> ⭐ ${kitchen.rating}</p>
        </div>
      </div>
    `;
  }

  const { data: foods, error: foodError } = await supabaseClient
    .from("foods")
    .select("*")
    .eq("kitchen_id", kitchenId)
    .order("created_at", { ascending: false });

  if (foodError) {
    console.log(foodError.message);
    return;
  }

  const foodList = document.getElementById("providerFoodList");
  if (!foodList) return;

  foodList.innerHTML = "";

  if (!foods || foods.length === 0) {
    foodList.innerHTML = `<div class="empty-box">No foods available for this kitchen yet.</div>`;
    return;
  }

  foods.forEach(food => {
    const imageSrc = food.image && food.image.trim() !== "" ? food.image : "images/hero2.jpg";

    foodList.innerHTML += `
      <div class="food-card">
        <img src="${imageSrc}" alt="${food.name}">
        <div class="card-body">
          <h3>${food.name}</h3>
          <p>${food.description}</p>
          <div class="meta-row">
            <span class="tag">${food.category}</span>
            <span class="price">₹${food.price}</span>
          </div>
          <div class="meta-row">
            <span>${food.kitchen_name}</span>
            <span class="rating">⭐ ${food.rating}</span>
          </div>
          <div class="order-box">
            <input type="number" min="1" value="1" id="qty-${food.id}" class="qty-input">
            <button class="btn small-action-btn" onclick="placeOrder('${food.id}', '${kitchen.id}', '${kitchen.kitchen_name}', '${food.name}', ${food.price})">Order Now</button>
          </div>
        </div>
      </div>
    `;
  });
}

async function placeOrder(foodId, kitchenId, kitchenName, foodName, price) {
  const customerEmail = localStorage.getItem("loggedInEmail");
  const role = localStorage.getItem("loggedInRole");

  if (!customerEmail || role !== "customer") {
    alert("Please login as customer to place orders");
    window.location.href = "login.html";
    return;
  }

  const qtyElement = document.getElementById(`qty-${foodId}`);
  const quantity = parseInt(qtyElement?.value) || 1;

  const totalPrice = quantity * price;

  const { error } = await supabaseClient.from("orders").insert([{
    customer_email: customerEmail,
    kitchen_id: kitchenId,
    kitchen_name: kitchenName,
    food_name: foodName,
    price: price,
    quantity: quantity,
    total_price: totalPrice,
    status: "Placed"
  }]);

  if (error) return alert(error.message);

  alert("Order placed successfully");
  window.location.href = "orders.html";
}

async function loadOrders() {
  const email = localStorage.getItem("loggedInEmail");
  const orderList = document.getElementById("orderList");
  if (!orderList) return;

  const { data, error } = await supabaseClient
    .from("orders")
    .select("*")
    .eq("customer_email", email)
    .order("created_at", { ascending: false });

  if (error) {
    console.log(error.message);
    orderList.innerHTML = `<div class="empty-box">Unable to load orders.</div>`;
    return;
  }

  orderList.innerHTML = "";

  if (!data || data.length === 0) {
    orderList.innerHTML = `<div class="empty-box">No orders found yet.</div>`;
    return;
  }

  data.forEach(order => {
    orderList.innerHTML += `
      <div class="order-card">
        <h3>${order.food_name || "Food Item"}</h3>
        <p><strong>Kitchen:</strong> ${order.kitchen_name || "-"}</p>
        <p><strong>Customer:</strong> ${order.customer_email || "-"}</p>
        <p><strong>Price:</strong> ₹${order.price || "-"}</p>
        <p><strong>Quantity:</strong> ${order.quantity || 1}</p>
        <p><strong>Total:</strong> ₹${order.total_price || "-"}</p>
        <p><strong>Status:</strong> <span class="status-badge">${order.status || "Placed"}</span></p>
      </div>
    `;
  });
}
async function loadMLRecommendations() {
  const preferredCategory = document.getElementById("preferredCategory")?.value || "";
  const maxBudget = document.getElementById("maxBudget")?.value || 99999;

  const { data, error } = await supabaseClient
    .from("foods")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.log(error.message);
    return;
  }

  const rankedFoods = rankFoodsWithSimpleML(data, {
    preferredCategory,
    maxBudget
  });

  renderRecommendedFoods("recommendedFoodList", rankedFoods.slice(0, 6));
}