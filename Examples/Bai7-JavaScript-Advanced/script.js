// Bài 7: JavaScript Nâng cao

// API Base URL
const API_BASE = "http://localhost:5001";

// Nếu UserService chạy port 5003 thì dùng 5003
// Nếu login nằm chung API 5001 thì đổi thành http://localhost:5001
const AUTH_API = "http://localhost:5001";

// =====================
// Helper DOM
// =====================
function getEl(id) {
    const el = document.getElementById(id);
    if (!el) {
        console.error(`Không tìm thấy element có id="${id}"`);
    }
    return el;
}

function setLoading(id, message) {
    const el = getEl(id);
    if (el) {
        el.classList.remove("error");
        el.innerHTML = `<span class="loading">${message}</span>`;
    }
}

function showError(id, error) {
    const el = getEl(id);
    if (el) {
        el.classList.add("error");
        el.innerHTML = `<strong>Lỗi:</strong> ${error.message || error}`;
    }
}

function normalizeArray(data) {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data.items)) return data.items;
    if (Array.isArray(data.data)) return data.data;
    if (Array.isArray(data.result)) return data.result;
    return [];
}

// =====================
// 1. ES6+ Features Demo
// =====================
function demoES6() {
    const resultDiv = getEl("es6Result");
    if (!resultDiv) return;

    let result = "<strong>ES6+ Features:</strong><br><br>";

    const name = "JavaScript";
    const version = "ES6";
    result += `1. Template Literals: Xin chào ${name} ${version}!<br><br>`;

    const person = { firstName: "Nguyễn", lastName: "Văn A", age: 25 };
    const { firstName, lastName } = person;
    result += `2. Destructuring: ${firstName} ${lastName}<br><br>`;

    const arr1 = [1, 2, 3];
    const arr2 = [...arr1, 4, 5];
    result += `3. Spread Operator: [${arr2}]<br><br>`;

    const multiply = (a, b) => a * b;
    result += `4. Arrow Function: multiply(3, 4) = ${multiply(3, 4)}<br><br>`;

    const greet = (name = "Guest") => `Hello, ${name}!`;
    result += `5. Default Params: ${greet()} và ${greet("User")}<br><br>`;

    const numbers = [1, 2, 3, 4, 5];
    result += `6. Array Methods:<br>
        - map: [${numbers.map(n => n * 2)}]<br>
        - filter: [${numbers.filter(n => n > 2)}]<br>
        - find: ${numbers.find(n => n > 3)}<br>
        - reduce: ${numbers.reduce((a, b) => a + b)}<br><br>`;

    const user = { profile: { name: "Test" } };
    result += `7. Optional Chaining: ${user?.profile?.name ?? "N/A"}<br>`;
    result += `   Nullish Coalescing: ${null ?? "default value"}`;

    resultDiv.innerHTML = result;
}

// =====================
// 2. Promise Demo
// =====================
function demoPromise() {
    const resultDiv = getEl("promiseResult");
    if (!resultDiv) return;

    resultDiv.classList.remove("error");
    resultDiv.innerHTML = '<span class="loading">Đang xử lý Promise...</span>';

    const myPromise = new Promise((resolve, reject) => {
        setTimeout(() => {
            const random = Math.random();
            if (random > 0.3) {
                resolve({
                    message: "Promise thành công!",
                    value: random.toFixed(2)
                });
            } else {
                reject(new Error("Promise thất bại!"));
            }
        }, 1500);
    });

    myPromise
        .then(result => {
            resultDiv.classList.remove("error");
            resultDiv.innerHTML = `
                <strong>Promise Resolved:</strong><br>
                Message: ${result.message}<br>
                Value: ${result.value}
            `;
        })
        .catch(error => {
            resultDiv.classList.add("error");
            resultDiv.innerHTML = `<strong>Promise Rejected:</strong><br>${error.message}`;
        });
}

function demoPromiseAll() {
    const resultDiv = getEl("promiseResult");
    if (!resultDiv) return;

    resultDiv.classList.remove("error");
    resultDiv.innerHTML = '<span class="loading">Đang chạy Promise.all...</span>';

    const promise1 = new Promise(resolve => setTimeout(() => resolve("Task 1 done"), 1000));
    const promise2 = new Promise(resolve => setTimeout(() => resolve("Task 2 done"), 1500));
    const promise3 = new Promise(resolve => setTimeout(() => resolve("Task 3 done"), 800));

    const startTime = Date.now();

    Promise.all([promise1, promise2, promise3])
        .then(results => {
            const endTime = Date.now();
            resultDiv.innerHTML = `
                <strong>Promise.all Results:</strong><br>
                ${results.map((r, i) => `${i + 1}. ${r}`).join("<br>")}<br><br>
                <em>Tổng thời gian: ${endTime - startTime}ms</em>
            `;
        })
        .catch(error => showError("promiseResult", error));
}

// =====================
// 3. Async/Await Demo
// =====================
async function demoAsyncAwait() {
    const resultDiv = getEl("asyncResult");
    if (!resultDiv) return;

    resultDiv.classList.remove("error");
    resultDiv.innerHTML = '<span class="loading">Đang chạy Async/Await...</span>';

    try {
        const step1 = await simulateAPI("Bước 1: Khởi tạo", 500);
        const step2 = await simulateAPI("Bước 2: Xác thực", 700);
        const step3 = await simulateAPI("Bước 3: Lấy dữ liệu", 600);
        const step4 = await simulateAPI("Bước 4: Xử lý", 400);

        resultDiv.innerHTML = `
            <strong>Async/Await Results:</strong><br>
            ✅ ${step1}<br>
            ✅ ${step2}<br>
            ✅ ${step3}<br>
            ✅ ${step4}<br><br>
            <em>Tất cả các bước đã hoàn thành!</em>
        `;
    } catch (error) {
        showError("asyncResult", error);
    }
}

function simulateAPI(message, delay) {
    return new Promise(resolve => {
        setTimeout(() => resolve(message + " - Hoàn thành!"), delay);
    });
}

// =====================
// 4. Fetch API - GET Products
// =====================
async function fetchProducts() {
    const resultDiv = getEl("fetchResult");
    const gridDiv = getEl("productGrid");
    if (!resultDiv || !gridDiv) return;

    resultDiv.classList.remove("error");
    resultDiv.innerHTML = '<span class="loading">Đang lấy dữ liệu từ server...</span>';
    gridDiv.innerHTML = "";

    try {
        const response = await fetch(`${API_BASE}/api/products`);

        if (!response.ok) {
            throw new Error(`HTTP Error: ${response.status}`);
        }

        const data = await response.json();
        const products = normalizeArray(data);

        if (products.length === 0) {
            resultDiv.innerHTML = "Không có sản phẩm nào.";
            return;
        }

        resultDiv.innerHTML = `<strong>Đã lấy ${products.length} sản phẩm:</strong>`;

        products.forEach(product => {
            const card = document.createElement("div");
            card.className = "product-card";

            card.innerHTML = `
                <h4>${product.name || "Không có tên"}</h4>
                <p>${product.description || "Không có mô tả"}</p>
                <p class="price">${formatPrice(product.price || 0)}</p>
                <p>Kho: ${product.stock ?? 0}</p>
                <p>Danh mục: ${product.category?.name || "N/A"}</p>
                <p>Hãng: ${product.manufacturer?.name || "N/A"}</p>
            `;

            gridDiv.appendChild(card);
        });

    } catch (error) {
        resultDiv.classList.add("error");
        resultDiv.innerHTML = `
            <strong>Lỗi lấy sản phẩm:</strong> ${error.message}<br>
            <em>Kiểm tra API: ${API_BASE}/api/products</em>
        `;
    }
}

async function fetchCategories() {
    const resultDiv = getEl("fetchResult");
    const gridDiv = getEl("productGrid");
    if (!resultDiv || !gridDiv) return;

    resultDiv.classList.remove("error");
    resultDiv.innerHTML = '<span class="loading">Đang lấy danh mục...</span>';
    gridDiv.innerHTML = "";

    try {
        const response = await fetch(`${API_BASE}/api/categories`);

        if (!response.ok) {
            throw new Error(`HTTP Error: ${response.status}`);
        }

        const data = await response.json();
        const categories = normalizeArray(data);

        if (categories.length === 0) {
            resultDiv.innerHTML = "Không có danh mục nào.";
            return;
        }

        resultDiv.innerHTML = `<strong>Danh mục (${categories.length}):</strong>`;

        categories.forEach(cat => {
            const card = document.createElement("div");
            card.className = "product-card";

            card.innerHTML = `
                <h4>${cat.name || "Không có tên"}</h4>
                <p>${cat.description || "Không có mô tả"}</p>
            `;

            gridDiv.appendChild(card);
        });

    } catch (error) {
        resultDiv.classList.add("error");
        resultDiv.innerHTML = `
            <strong>Lỗi lấy danh mục:</strong> ${error.message}<br>
            <em>Kiểm tra API: ${API_BASE}/api/categories</em>
        `;
    }
}

// =====================
// 5. POST Request - Login
// =====================
async function login() {
    const usernameInput = getEl("loginUsername");
    const passwordInput = getEl("loginPassword");
    const resultDiv = getEl("loginResult");

    if (!usernameInput || !passwordInput || !resultDiv) return;

    const username = usernameInput.value.trim();
    const password = passwordInput.value.trim();

    resultDiv.classList.remove("error");

    if (!username || !password) {
        resultDiv.classList.add("error");
        resultDiv.innerHTML = "Vui lòng nhập username và password.";
        return;
    }

    resultDiv.innerHTML = '<span class="loading">Đang đăng nhập...</span>';

    try {
        const response = await fetch(`${AUTH_API}/api/auth/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ username, password })
        });

        let data = {};
        try {
            data = await response.json();
        } catch {
            data = {};
        }

        if (!response.ok) {
            throw new Error(data.message || `HTTP Error: ${response.status}`);
        }

        resultDiv.classList.remove("error");
        resultDiv.innerHTML = `
            <strong>Đăng nhập thành công!</strong><br>
            User: ${data.username || username}<br>
            Name: ${data.name || "N/A"}<br>
            Role: ${data.role || "N/A"}<br>
            Token: <code>${data.token ? data.token.substring(0, 50) + "..." : "Không có token"}</code>
        `;

        if (data.token) {
            localStorage.setItem("token", data.token);
        }

        localStorage.setItem("user", JSON.stringify(data));

    } catch (error) {
        resultDiv.classList.add("error");
        resultDiv.innerHTML = `
            <strong>Lỗi đăng nhập:</strong> ${error.message}<br>
            <em>Kiểm tra UserService: ${AUTH_API}/api/auth/login</em>
        `;
    }
}

// =====================
// Helper function
// =====================
function formatPrice(price) {
    return new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND"
    }).format(Number(price) || 0);
}

console.log("Bài 7 - JavaScript Nâng cao đã được load!");