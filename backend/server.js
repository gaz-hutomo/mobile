const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// Konfigurasi koneksi MySQL
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '', // sesuaikan dengan password MySQL Anda
  database: 'booking_hotel_db'
});

db.connect((err) => {
  if (err) {
    console.error('Error connecting to MySQL:', err);
    return;
  }
  console.log('Connected to MySQL database: booking_hotel_db');
  initDatabase();
});

function initDatabase() {
  const createUsersTable = `
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        phone VARCHAR(50) NOT NULL DEFAULT '',
        password VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;
    
    const createHotelsTable = `
      CREATE TABLE IF NOT EXISTS hotels (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        location VARCHAR(255) NOT NULL,
        description TEXT,
        rating FLOAT NOT NULL,
        image_url VARCHAR(500) NOT NULL,
        category VARCHAR(100) DEFAULT 'Hotel'
      )
    `;

    const createRoomsTable = `
      CREATE TABLE IF NOT EXISTS rooms (
        id INT AUTO_INCREMENT PRIMARY KEY,
        hotel_id INT NOT NULL,
        room_name VARCHAR(255) NOT NULL,
        price DECIMAL(10,2) NOT NULL,
        capacity INT NOT NULL,
        image_url VARCHAR(500),
        FOREIGN KEY (hotel_id) REFERENCES hotels(id) ON DELETE CASCADE
      )
    `;

    const createBookingsTable = `
      CREATE TABLE IF NOT EXISTS bookings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        hotel_id INT NOT NULL,
        room_id INT NOT NULL,
        check_in_date DATE NOT NULL,
        check_out_date DATE NOT NULL,
        guest_name VARCHAR(255) NOT NULL DEFAULT '',
        guest_email VARCHAR(255) NOT NULL DEFAULT '',
        guest_phone VARCHAR(50) NOT NULL DEFAULT '',
        room_count INT NOT NULL DEFAULT 1,
        total_price DECIMAL(10,2) NOT NULL,
        status ENUM('Pending', 'Paid', 'Cancelled') DEFAULT 'Pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (hotel_id) REFERENCES hotels(id) ON DELETE CASCADE,
        FOREIGN KEY (room_id) REFERENCES rooms(id)
      )
    `;

    const createPaymentsTable = `
      CREATE TABLE IF NOT EXISTS payments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        booking_id INT NOT NULL,
        method VARCHAR(100) NOT NULL,
        amount DECIMAL(10,2) NOT NULL,
        status VARCHAR(50) DEFAULT 'Paid',
        payment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
      )
    `;

    const createFavoritesTable = `
      CREATE TABLE IF NOT EXISTS favorites (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        hotel_id INT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (hotel_id) REFERENCES hotels(id) ON DELETE CASCADE
      )
    `;

    const createReviewsTable = `
      CREATE TABLE IF NOT EXISTS reviews (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        hotel_id INT NOT NULL,
        rating INT NOT NULL,
        comment TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (hotel_id) REFERENCES hotels(id) ON DELETE CASCADE
      )
    `;

    db.query(createUsersTable, (err) => {
      if (err) console.error('Error users table:', err);
      db.query(createHotelsTable, (err) => {
        if (err) console.error('Error hotels table:', err);
        db.query(createRoomsTable, (err) => {
          if (err) console.error('Error rooms table:', err);
          db.query(createBookingsTable, (err) => {
            if (err) console.error('Error bookings table:', err);
            db.query(createPaymentsTable, (err) => {
              if (err) console.error('Error payments table:', err);
              db.query(createFavoritesTable, (err) => {
                if (err) console.error('Error favorites table:', err);
                db.query(createReviewsTable, (err) => {
                  if (err) console.error('Error reviews table:', err);
                  migrateSchema(() => {
                    db.query('SELECT COUNT(*) AS count FROM hotels', (err, rows) => {
                      if (!err && rows[0].count === 0) seedData();
                      else console.log('Database ready.');
                    });
                  });
                });
              });
            });
          });
        });
      });
    });
}

/** Add columns that may be missing on older database schemas */
function migrateSchema(done) {
  const migrations = [
    'ALTER TABLE bookings ADD COLUMN guest_name VARCHAR(255) NOT NULL DEFAULT \'\'',
    'ALTER TABLE bookings ADD COLUMN guest_email VARCHAR(255) NOT NULL DEFAULT \'\'',
    'ALTER TABLE bookings ADD COLUMN guest_phone VARCHAR(50) NOT NULL DEFAULT \'\'',
    'ALTER TABLE bookings ADD COLUMN room_count INT NOT NULL DEFAULT 1',
  ];

  let index = 0;
  const runNext = () => {
    if (index >= migrations.length) {
      done();
      return;
    }
    db.query(migrations[index], (err) => {
      if (err && err.code !== 'ER_DUP_FIELDNAME') {
        console.error('Migration warning:', err.message);
      }
      index += 1;
      runNext();
    });
  };
  runNext();
}

function seedData() {
  console.log("Seeding StayLux Database...");
  // Seed Users
  const users = [
    ['Sarah Johnson', 'sarah@gmail.com', '081234567890', 'password123']
  ];
  db.query("INSERT INTO users (name, email, phone, password) VALUES ?", [users], (err) => {
    if (err) console.error('Error seeding users:', err);

    // Seed Hotels
    const hotels = [
      ['The Ritz-Carlton, Bali', 'Nusa Dua, Bali', 'An ultra-luxury resort perched on pristine white sands, offering magnificent suites and villas with breathtaking views.', 4.9, 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1000&q=80', 'Resort'],
      ['Pullman Jakarta Central Park', 'Jakarta Barat, Jakarta', 'A modern 5-star hotel in Jakarta, directly connected to Central Park Mall. Perfect for business and leisure.', 4.7, 'https://images.unsplash.com/photo-1551882547-ff40c0d5b5a4?auto=format&fit=crop&w=1000&q=80', 'Hotel'],
      ['Padma Hotel Bandung', 'Ciumbuleuit, Bandung', 'Nestled in the green hills of Bandung, offering stunning valley views, warm hospitality, and pure relaxation.', 4.8, 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1000&q=80', 'Hotel'],
      ['Alila Villas Uluwatu', 'Uluwatu, Bali', 'Poised on an elevated plateau that meets with limestone cliffs sweeping down to the ocean, the view is spectacular.', 4.9, 'https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=1000&q=80', 'Villa'],
      ['Ascott Jakarta', 'Jakarta Pusat, Jakarta', 'Spacious serviced apartments in the golden triangle of Jakarta, perfect for long stays or family trips.', 4.6, 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1000&q=80', 'Apartment']
    ];

    const insertHotel = 'INSERT INTO hotels (name, location, description, rating, image_url, category) VALUES ?';
    db.query(insertHotel, [hotels], (err, hotelResults) => {
      if (err) {
        console.error('Error seeding hotels:', err);
        return;
      }

      // Seed Rooms
      const rooms = [
        [1, 'Ocean View Suite', 2500000.00, 2, 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=500&q=80'],
        [1, 'Cliff Villa with Pool', 5500000.00, 4, 'https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=500&q=80'],
        [2, 'Deluxe Room', 1200000.00, 2, 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=500&q=80'],
        [2, 'Executive Suite', 2100000.00, 2, 'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=500&q=80'],
        [3, 'Premier Room', 1500000.00, 2, 'https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=500&q=80'],
        [3, 'Family Suite', 3000000.00, 4, 'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=500&q=80'],
        [4, 'One-Bedroom Pool Villa', 6000000.00, 2, 'https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=500&q=80'],
        [5, 'Two-Bedroom Executive Apartment', 2800000.00, 4, 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=500&q=80']
      ];

      const insertRoom = 'INSERT INTO rooms (hotel_id, room_name, price, capacity, image_url) VALUES ?';
      db.query(insertRoom, [rooms], (err) => {
        if (err) console.error('Error seeding rooms:', err);

        // Seed Reviews
        const reviews = [
          [1, 1, 5, 'Highly recommended! Breathtaking view and incredible service.'],
          [1, 2, 4, 'Very comfortable stay, directly connected to the mall. Excellent location.'],
          [1, 3, 5, 'Best hotel in Bandung. The pool heating is great and nice mountain breeze.']
        ];
        db.query("INSERT INTO reviews (user_id, hotel_id, rating, comment) VALUES ?", [reviews], (err) => {
          if (err) console.error('Error seeding reviews:', err);
          console.log("StayLux database seeding successfully completed!");
        });
      });
    });
  });
}

// ----------------- AUTH ENDPOINTS -----------------
app.post('/api/register', (req, res) => {
  const { name, email, phone, password } = req.body;
  if (!name || !email || !phone || !password) {
    return res.status(400).json({ error: "All fields are required" });
  }
  const query = 'INSERT INTO users (name, email, phone, password) VALUES (?, ?, ?, ?)';
  db.query(query, [name, email, phone, password], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true, message: 'User registered successfully' });
  });
});

app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  const query = 'SELECT id, name, email, phone FROM users WHERE email = ? AND password = ?';
  db.query(query, [email, password], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    if (results.length > 0) {
      res.json({ success: true, user: results[0] });
    } else {
      res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
  });
});

app.post('/api/reset-password', (req, res) => {
  const { email, newPassword } = req.body;
  const query = 'UPDATE users SET password = ? WHERE email = ?';
  db.query(query, [newPassword, email], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    if (result.affectedRows > 0) {
      res.json({ success: true, message: 'Password updated successfully' });
    } else {
      res.status(404).json({ success: false, message: 'Email not found' });
    }
  });
});

// ----------------- EXPLORE ENDPOINTS -----------------
app.get('/api/hotels', (req, res) => {
  const { location, name, category, min_price, max_price, rating } = req.query;
  
  let sql = `
    SELECT h.*, COALESCE(MIN(r.price), 1000000) AS price_starts_at 
    FROM hotels h 
    LEFT JOIN rooms r ON h.id = r.hotel_id 
  `;
  const params = [];
  const conditions = [];
  
  if (location) {
    conditions.push("(h.location LIKE ? OR h.name LIKE ?)");
    params.push(`%${location}%`, `%${location}%`);
  }
  if (name) {
    conditions.push("h.name LIKE ?");
    params.push(`%${name}%`);
  }
  if (category && category !== 'All') {
    conditions.push("h.category = ?");
    params.push(category);
  }
  if (rating) {
    conditions.push("h.rating >= ?");
    params.push(Number(rating));
  }
  
  if (conditions.length > 0) {
    sql += " WHERE " + conditions.join(" AND ");
  }
  
  sql += " GROUP BY h.id ";
  
  if (min_price || max_price) {
    const havingConditions = [];
    if (min_price) {
      havingConditions.push("price_starts_at >= ?");
      params.push(Number(min_price));
    }
    if (max_price) {
      havingConditions.push("price_starts_at <= ?");
      params.push(Number(max_price));
    }
    sql += " HAVING " + havingConditions.join(" AND ");
  }
  
  db.query(sql, params, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

app.get('/api/hotels/:id', (req, res) => {
  const { id } = req.params;
  const { userId } = req.query;
  
  const hotelQuery = "SELECT * FROM hotels WHERE id = ?";
  db.query(hotelQuery, [id], (err, hotelResults) => {
    if (err) return res.status(500).json({ error: err.message });
    if (hotelResults.length === 0) return res.status(404).json({ error: "Hotel not found" });
    
    const hotel = hotelResults[0];
    
    // Fetch rooms
    const roomsQuery = "SELECT * FROM rooms WHERE hotel_id = ?";
    db.query(roomsQuery, [id], (err, roomsResults) => {
      if (err) return res.status(500).json({ error: err.message });
      hotel.rooms = roomsResults;
      
      // Fetch reviews
      const reviewsQuery = `
        SELECT r.*, u.name as user_name 
        FROM reviews r 
        JOIN users u ON r.user_id = u.id 
        WHERE r.hotel_id = ? 
        ORDER BY r.created_at DESC
      `;
      db.query(reviewsQuery, [id], (err, reviewsResults) => {
        if (err) return res.status(500).json({ error: err.message });
        hotel.reviews = reviewsResults;
        
        // Check if favorited by user
        if (userId) {
          const favQuery = "SELECT id FROM favorites WHERE user_id = ? AND hotel_id = ?";
          db.query(favQuery, [userId, id], (err, favResults) => {
            if (err) return res.status(500).json({ error: err.message });
            hotel.is_favorited = favResults.length > 0;
            res.json(hotel);
          });
        } else {
          hotel.is_favorited = false;
          res.json(hotel);
        }
      });
    });
  });
});

app.post('/api/hotels/:id/reviews', (req, res) => {
  const { id } = req.params;
  const { user_id, rating, comment } = req.body;
  if (!user_id || !rating) return res.status(400).json({ error: "Missing required fields" });
  
  const insertQuery = "INSERT INTO reviews (user_id, hotel_id, rating, comment) VALUES (?, ?, ?, ?)";
  db.query(insertQuery, [user_id, id, rating, comment], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    
    const updateRatingQuery = `
      UPDATE hotels 
      SET rating = (SELECT ROUND(AVG(rating), 1) FROM reviews WHERE hotel_id = ?) 
      WHERE id = ?
    `;
    db.query(updateRatingQuery, [id, id], (err) => {
      if (err) console.error("Error updating hotel rating average:", err);
      res.json({ success: true, message: "Review added successfully" });
    });
  });
});

app.post('/api/hotels/:id/favorite', (req, res) => {
  const { id } = req.params;
  const { user_id } = req.body;
  if (!user_id) return res.status(400).json({ error: "Missing user_id" });
  
  const checkQuery = "SELECT id FROM favorites WHERE user_id = ? AND hotel_id = ?";
  db.query(checkQuery, [user_id, id], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    
    if (results.length > 0) {
      const deleteQuery = "DELETE FROM favorites WHERE user_id = ? AND hotel_id = ?";
      db.query(deleteQuery, [user_id, id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true, is_favorited: false, message: "Removed from favorites" });
      });
    } else {
      const insertQuery = "INSERT INTO favorites (user_id, hotel_id) VALUES (?, ?)";
      db.query(insertQuery, [user_id, id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true, is_favorited: true, message: "Added to favorites" });
      });
    }
  });
});

app.get('/api/users/:userId/favorites', (req, res) => {
  const { userId } = req.params;
  const query = `
    SELECT h.*, COALESCE(MIN(r.price), 1000000) AS price_starts_at 
    FROM favorites f 
    JOIN hotels h ON f.hotel_id = h.id 
    LEFT JOIN rooms r ON h.id = r.hotel_id 
    WHERE f.user_id = ? 
    GROUP BY h.id
  `;
  db.query(query, [userId], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

app.get('/api/hotels/:hotelId/rooms', (req, res) => {
  const { hotelId } = req.params;
  const { check_in, check_out } = req.query;

  if (!check_in || !check_out) {
    return res.status(400).json({ error: "check_in and check_out dates are required" });
  }
  
  const query = `
    SELECT r.* 
    FROM rooms r
    WHERE r.hotel_id = ? 
    AND r.id NOT IN (
      SELECT b.room_id 
      FROM bookings b
      WHERE b.status != 'Cancelled'
      AND (b.check_in_date < ? AND b.check_out_date > ?)
    )
  `;

  db.query(query, [hotelId, check_out, check_in], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// ----------------- BOOKING ENDPOINTS -----------------
app.post('/api/bookings', (req, res) => {
  const { user_id, hotel_id, room_id, check_in, check_out, total_price, guest_name, guest_email, guest_phone, room_count } = req.body;

  if (!user_id || !hotel_id || !room_id || !check_in || !check_out || !total_price) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  const checkOverlapQuery = `
    SELECT id FROM bookings
    WHERE room_id = ?
    AND status != 'Cancelled'
    AND (check_in_date < ? AND check_out_date > ?)
  `;

  db.query(checkOverlapQuery, [room_id, check_out, check_in], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    
    if (results.length > 0) {
      return res.status(409).json({ success: false, error: "Sorry, this room was just booked for the selected dates." });
    }

    const insertQuery = 'INSERT INTO bookings (user_id, hotel_id, room_id, check_in_date, check_out_date, total_price, status, guest_name, guest_email, guest_phone, room_count) VALUES (?, ?, ?, ?, ?, ?, "Pending", ?, ?, ?, ?)';
    db.query(insertQuery, [user_id, hotel_id, room_id, check_in, check_out, total_price, guest_name || '', guest_email || '', guest_phone || '', room_count || 1], (insertErr, result) => {
      if (insertErr) return res.status(500).json({ error: insertErr.message });
      res.json({ success: true, message: 'Booking created successfully', booking_id: result.insertId });
    });
  });
});

app.get('/api/users/:userId/bookings', (req, res) => {
  const { userId } = req.params;
  const query = `
    SELECT b.*, r.room_name, h.name as hotel_name, h.image_url 
    FROM bookings b
    JOIN rooms r ON b.room_id = r.id
    JOIN hotels h ON b.hotel_id = h.id
    WHERE b.user_id = ?
    ORDER BY b.created_at DESC
  `;
  db.query(query, [userId], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

app.put('/api/bookings/:id/pay', (req, res) => {
  const { id } = req.params;
  const query = 'UPDATE bookings SET status = "Paid" WHERE id = ?';
  db.query(query, [id], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true, message: 'Payment successful, booking confirmed!' });
  });
});

app.delete('/api/bookings/:id', (req, res) => {
  const { id } = req.params;
  const query = 'UPDATE bookings SET status = "Cancelled" WHERE id = ?';
  db.query(query, [id], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true, message: 'Booking cancelled successfully' });
  });
});

// ----------------- PAYMENT SIMULATION -----------------
app.post('/api/payments', (req, res) => {
  const { booking_id, method, amount } = req.body;
  if (!booking_id || !method || !amount) {
    return res.status(400).json({ error: "Missing required fields" });
  }
  
  const insertQuery = "INSERT INTO payments (booking_id, method, amount, status) VALUES (?, ?, ?, 'Paid')";
  db.query(insertQuery, [booking_id, method, amount], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    
    const updateBookingQuery = "UPDATE bookings SET status = 'Paid' WHERE id = ?";
    db.query(updateBookingQuery, [booking_id], (err) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ success: true, message: "Payment recorded and booking confirmed!" });
    });
  });
});

// ----------------- PROFILE ENDPOINTS -----------------
app.get('/api/users/:id', (req, res) => {
  const { id } = req.params;
  db.query("SELECT id, name, email, phone, created_at FROM users WHERE id = ?", [id], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    if (results.length === 0) return res.status(404).json({ error: "User not found" });
    res.json(results[0]);
  });
});

app.put('/api/users/:id', (req, res) => {
  const { id } = req.params;
  const { name, email, phone } = req.body;
  if (!name || !email || !phone) {
    return res.status(400).json({ error: "All fields are required" });
  }
  const updateQuery = "UPDATE users SET name = ?, email = ?, phone = ? WHERE id = ?";
  db.query(updateQuery, [name, email, phone, id], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true, message: "Profile updated successfully" });
  });
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Backend server is running on http://localhost:${PORT}`);
});
