// src/pages/HomePage.jsx
import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getCars } from '../services/carsApi.js';

function HomePage() {
  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [transmission, setTransmission] = useState('');
  const [sortBy, setSortBy] = useState('price-asc');

  useEffect(() => {
    setLoading(true);
    getCars()
      .then((res) => setCars(res || []))
      .catch((err) => {
        console.error(err);
        setError('โหลดข้อมูลรถไม่สำเร็จ');
      })
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(
    () =>
      Array.from(
        new Set(cars.map((c) => c.category).filter(Boolean)),
      ),
    [cars],
  );

  const transmissions = useMemo(
    () =>
      Array.from(
        new Set(cars.map((c) => c.transmission).filter(Boolean)),
      ),
    [cars],
  );

  const filteredCars = useMemo(() => {
    let list = [...cars];

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((c) => {
        const text =
          `${c.name} ${c.brand} ${c.model} ${c.category}`.toLowerCase();
        return text.includes(q);
      });
    }

    if (category) {
      list = list.filter((c) => c.category === category);
    }

    if (transmission) {
      list = list.filter((c) => c.transmission === transmission);
    }

    list.sort((a, b) => {
      const priceA = Number(a?.dailyRates?.['1'] || 0);
      const priceB = Number(b?.dailyRates?.['1'] || 0);

      if (sortBy === 'price-asc') return priceA - priceB;
      if (sortBy === 'price-desc') return priceB - priceA;
      if (sortBy === 'year-desc') return (b.year || 0) - (a.year || 0);
      return 0;
    });

    return list;
  }, [cars, search, category, transmission, sortBy]);

  const totalCars = cars.length;

  return (
    <div className="page-container home-page">
      {/* HERO */}
      <section className="home-hero">
        <div className="home-hero-grid">
          <div className="home-hero-left">
            <div className="home-hero-pill">
              <span className="dot-live" />
              จองรถได้ในไม่กี่คลิก
            </div>
            <h1>
              เช่ารถง่าย ๆ
              <br />
              พร้อมออกเดินทางกับ <span className="brand-highlight">DriveX</span>
            </h1>
            <p className="home-hero-sub">
              เลือกรถที่ตรงสไตล์คุณ ตั้งแต่ Eco Car ถึง SUV สำหรับทั้งเที่ยว
              และทริปทำงาน พร้อมระบบจองออนไลน์ และอัปโหลดสลิปในที่เดียว
            </p>
            <div className="home-hero-stats">
              <div className="stat-card">
                <span className="stat-label">รถพร้อมให้เช่า</span>
                <span className="stat-value">
                  {totalCars}
                  <span className="stat-unit"> คัน</span>
                </span>
              </div>
              <div className="stat-card">
                <span className="stat-label">เริ่มต้นเพียง</span>
                <span className="stat-value">
                  {cars.length
                    ? Math.min(
                        ...cars.map((c) => Number(c?.dailyRates?.['1'] || 999999)),
                      )
                    : '-'}
                  <span className="stat-unit"> ฿ / วัน</span>
                </span>
              </div>
            </div>
          </div>

          <div className="home-hero-right">
            <div className="hero-card">
              <p className="hero-card-title">ค้นหารถเช่าที่เหมาะกับคุณ</p>
              <p className="hero-card-sub">
                เลือกช่วงวันที่และประเภทของรถ จากนั้นกดดูรายละเอียดได้เลย
              </p>
              <div className="hero-badges">
                <span className="hero-badge">• ชำระมัดจำออนไลน์</span>
                <span className="hero-badge">• ยืนยันการจองผ่าน Admin</span>
                <span className="hero-badge">• รองรับ slip โอนเงิน</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FILTER BAR */}
      <section className="home-filters">
        <div className="home-filters-inner">
          <div className="filter-group wide">
            <label>ค้นหารถ</label>
            <input
              type="text"
              placeholder="ค้นหาชื่อรถ, ยี่ห้อ, ประเภท..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="filter-group">
            <label>ประเภทรถ</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">ทั้งหมด</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label>เกียร์</label>
            <select
              value={transmission}
              onChange={(e) => setTransmission(e.target.value)}
            >
              <option value="">ทั้งหมด</option>
              {transmissions.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label>จัดเรียง</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="price-asc">ราคาต่ำ → สูง</option>
              <option value="price-desc">ราคาสูง → ต่ำ</option>
              <option value="year-desc">ปีใหม่ก่อน</option>
            </select>
          </div>
        </div>
      </section>

      {/* RESULTS */}
      <section className="home-results">
        {loading && <p>กำลังโหลดรายการรถ...</p>}
        {error && !loading && <p className="error-text">{error}</p>}

        {!loading && !error && (
          <>
            <div className="results-header">
              <h2>รถที่พร้อมให้เช่า</h2>
              <span className="results-count">
                พบ {filteredCars.length} จากทั้งหมด {cars.length} คัน
              </span>
            </div>

            {filteredCars.length === 0 ? (
              <p className="text-muted">ยังไม่พบรถที่ตรงกับการค้นหา</p>
            ) : (
              <div className="car-list">
                {filteredCars.map((car) => {
                  const imageUrl =
                    (car.images && car.images[0]) ||
                    car.imageUrl ||
                    // placeholder สวย ๆ ชั่วคราว
                    'https://images.pexels.com/photos/210019/pexels-photo-210019.jpeg';

                  return (
                    <Link
                      to={`/cars/${car._id}`}
                      key={car._id}
                      className="car-card"
                    >
                      <div className="car-card-image-wrapper">
                        <img
                          src={imageUrl}
                          alt={car.name}
                          className="car-card-image"
                        />
                      </div>

                      <div className="car-card-top">
                        <div className="car-chip-row">
                          {car.category && (
                            <span className="car-chip">{car.category}</span>
                          )}
                          {car.transmission && (
                            <span className="car-chip subtle">
                              {car.transmission}
                            </span>
                          )}
                        </div>
                        <h3>{car.name}</h3>
                        <p>
                          {car.brand} • {car.model} • {car.year || 'ไม่ระบุปี'}
                        </p>
                      </div>

                      <div className="car-card-bottom">
                        <div className="price-pill">
                          <span className="price-main">
                            {car.dailyRates?.['1']
                              ? `${car.dailyRates['1']} ฿`
                              : '—'}
                          </span>
                          <span className="price-sub">/ วัน</span>
                        </div>
                        <span className="car-cta">ดูรายละเอียด</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

export default HomePage;
