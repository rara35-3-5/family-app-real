import React, { useState, useEffect } from 'react';

const firebase_url =
  'https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js';
const firestore_url =
  'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore-compat.js';

export default function App() {
  const [lines, setLines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [db, setDb] = useState(null);

  const defaultForm = {
    owner: '',
    provider: '',
    planName: '',
    price: '',
    endDate: '',
    benefitsList: [
      {
        id: Date.now(),
        name: '사은품',
        dates: [{ id: Date.now() + 1, date: '', isReceived: false }],
      },
    ],
  };
  const [formData, setFormData] = useState(defaultForm);

  const getDDay = (targetDate) => {
    if (!targetDate) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(targetDate);
    target.setHours(0, 0, 0, 0);
    const diff = target - today;
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    return days;
  };

  useEffect(() => {
    if (!document.getElementById('tailwind-css')) {
      const link = document.createElement('script');
      link.id = 'tailwind-css';
      link.src = 'https://cdn.tailwindcss.com';
      document.head.appendChild(link);
    }
    const loadScript = (url) =>
      new Promise((res) => {
        const s = document.createElement('script');
        s.src = url;
        s.onload = res;
        document.head.appendChild(s);
      });
    const init = async () => {
      await loadScript(firebase_url);
      await loadScript(firestore_url);
      const firebaseConfig = {
        apiKey: 'AIzaSyAF2uHqJLbDA9ihday19C0hVxvVLxcP0Yk',
        authDomain: 'family-mvno.firebaseapp.com',
        projectId: 'family-mvno',
        storageBucket: 'family-mvno.firebasestorage.app',
        messagingSenderId: '1026904799224',
        appId: '1:1026904799224:web:ff1e62c78523558cc2880d',
      };
      if (!window.firebase.apps.length)
        window.firebase.initializeApp(firebaseConfig);
      const firestoreDb = window.firebase.firestore();
      setDb(firestoreDb);
      firestoreDb.collection('lines').onSnapshot((snapshot) => {
        const data = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        setLines(data);
        setLoading(false);
      });
    };
    init();
  }, []);

  const openEditModal = (line) => {
    setEditingId(line.id);
    setFormData(JSON.parse(JSON.stringify(line)));
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
    setFormData(defaultForm);
  };

  const saveLine = async () => {
    if (!formData.owner || !formData.endDate)
      return alert('명의자와 만료일은 필수입니다!');
    if (editingId) {
      await db.collection('lines').doc(editingId).update(formData);
    } else {
      await db.collection('lines').add(formData);
    }
    closeModal();
  };

  const deleteLine = async (id, e) => {
    e.stopPropagation();
    if (window.confirm('정말 삭제하시겠습니까?')) {
      await db.collection('lines').doc(id).delete();
    }
  };

  const removeDateRow = (bIdx, dIdx) => {
    const newFormData = { ...formData };
    newFormData.benefitsList[bIdx].dates.splice(dIdx, 1);
    setFormData(newFormData);
  };

  const toggleCheck = async (e, lineId, benefitId, dateId) => {
    e.stopPropagation();
    const line = lines.find((l) => l.id === lineId);
    const updatedBenefits = line.benefitsList.map((benefit) => {
      if (benefit.id === benefitId) {
        return {
          ...benefit,
          dates: benefit.dates.map((d) =>
            d.id === dateId ? { ...d, isReceived: !d.isReceived } : d
          ),
        };
      }
      return benefit;
    });
    await db
      .collection('lines')
      .doc(lineId)
      .update({ benefitsList: updatedBenefits });
  };

  if (loading)
    return (
      <div className="flex h-screen items-center justify-center bg-blue-50 text-blue-600 font-bold font-sans tracking-tighter">
        데이터 불러오는 중...
      </div>
    );

  return (
    <div className="min-h-screen bg-gray-50 p-4 font-sans max-w-md mx-auto relative shadow-2xl overflow-x-hidden">
      <header className="bg-gradient-to-br from-blue-600 to-blue-700 text-white p-7 rounded-[2rem] mb-6 shadow-xl shadow-blue-100 font-sans">
        <h1 className="text-2xl font-black tracking-tight leading-none italic font-sans">
          가족 회선 관리
        </h1>
        <p className="text-blue-100 text-[10px] font-bold mt-2 opacity-90 underline decoration-blue-400 font-sans">
          총 {lines.length}개의 회선이 연결됨
        </p>
      </header>

      <main className="space-y-4 pb-28 font-sans">
        {lines
          .sort((a, b) => new Date(a.endDate) - new Date(b.endDate))
          .map((line) => {
            const dday = getDDay(line.endDate);
            const isUrgent = dday !== null && dday <= 30;

            return (
              <div
                key={line.id}
                onClick={() => openEditModal(line)}
                className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 relative active:scale-[0.97] transition-all cursor-pointer font-sans"
              >
                <button
                  onClick={(e) => deleteLine(line.id, e)}
                  className="absolute top-2 right-4 p-2 text-gray-300 hover:text-red-500 text-[10px] font-black transition-colors z-10 font-sans"
                >
                  삭제
                </button>

                <div className="flex justify-between items-start mb-5 font-sans">
                  <div className="font-sans">
                    <span className="bg-blue-50 text-blue-600 text-[9px] px-2 py-0.5 rounded-full font-black border border-blue-100 mb-2 inline-block uppercase tracking-wider font-sans">
                      {line.provider}
                    </span>
                    <h3 className="text-xl font-black text-gray-900 leading-none tracking-tight font-sans">
                      {line.owner}{' '}
                      <span className="text-gray-400 font-bold text-xs font-sans">
                        명의
                      </span>
                    </h3>
                    <p className="text-gray-400 text-[11px] mt-1 font-bold font-sans">
                      {line.planName}
                    </p>
                    {line.price && (
                      <p className="text-blue-600 text-[15px] font-black mt-2 tracking-tighter font-sans">
                        {Number(line.price).toLocaleString()}원
                      </p>
                    )}
                  </div>
                  <div className="text-right mt-4 font-sans">
                    <p
                      className={`text-[12px] font-black italic mb-1 font-sans ${
                        isUrgent
                          ? 'text-red-500 animate-pulse'
                          : 'text-blue-500'
                      }`}
                    >
                      {dday === 0
                        ? '오늘 만료'
                        : dday > 0
                        ? `D-${dday}`
                        : `만료됨 (D+${Math.abs(dday)})`}
                    </p>
                    <p className="text-[9px] text-gray-300 font-black uppercase tracking-widest mb-1 font-sans">
                      할인 종료일
                    </p>
                    <p className="font-black text-blue-600 text-lg leading-none tracking-tighter font-sans">
                      {line.endDate}
                    </p>
                  </div>
                </div>

                {line.benefitsList?.map((benefit) => (
                  <div
                    key={benefit.id}
                    className="mt-3 p-4 bg-gray-50 rounded-2xl border border-gray-50 font-sans"
                  >
                    <p className="text-[9px] font-black text-purple-600 mb-3 flex items-center gap-1 italic font-sans">
                      <span className="bg-purple-100 px-2 py-0.5 rounded uppercase font-sans">
                        사은품
                      </span>{' '}
                      {benefit.name}
                    </p>
                    <div className="space-y-2 font-sans">
                      {benefit.dates?.map((d) => (
                        <div
                          key={d.id}
                          className="flex justify-between items-center py-1 border-b border-white last:border-0 font-sans"
                        >
                          <span
                            className={`text-[12px] font-bold font-sans ${
                              d.isReceived
                                ? 'text-gray-300 line-through'
                                : 'text-gray-700 tracking-tight'
                            }`}
                          >
                            {d.date || '날짜 미정'}
                          </span>
                          <button
                            onClick={(e) =>
                              toggleCheck(e, line.id, benefit.id, d.id)
                            }
                            className={`w-5 h-5 rounded-lg flex items-center justify-center border-2 transition-all font-sans ${
                              d.isReceived
                                ? 'bg-green-500 border-green-500 text-white shadow-lg scale-110'
                                : 'bg-white border-gray-200'
                            }`}
                          >
                            {d.isReceived && (
                              <span className="text-[10px] font-black italic font-sans">
                                V
                              </span>
                            )}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
      </main>

      <button
        onClick={() => setIsModalOpen(true)}
        className="fixed bottom-10 right-8 w-16 h-16 bg-blue-600 text-white rounded-full text-4xl shadow-2xl z-20 flex items-center justify-center active:scale-90 transition-all font-light font-sans"
      >
        +
      </button>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/70 z-30 flex items-center justify-center p-5 backdrop-blur-md font-sans">
          <div className="bg-white w-full rounded-[3rem] p-8 max-h-[85vh] overflow-y-auto shadow-2xl border-4 border-blue-50 font-sans">
            <div className="flex justify-between items-center mb-8 font-sans">
              <h2 className="text-2xl font-black text-gray-900 italic tracking-tighter uppercase font-sans">
                {editingId ? '정보 수정' : '새 회선 추가'}
              </h2>
              {formData.endDate && (
                <span
                  className={`text-sm font-black italic font-sans ${
                    getDDay(formData.endDate) <= 30
                      ? 'text-red-500'
                      : 'text-blue-500'
                  }`}
                >
                  {getDDay(formData.endDate) === 0
                    ? '오늘 만료'
                    : getDDay(formData.endDate) > 0
                    ? `D-${getDDay(formData.endDate)}`
                    : `만료됨`}
                </span>
              )}
            </div>
            <div className="space-y-5 font-sans">
              <div className="grid grid-cols-2 gap-4 font-sans">
                <div className="space-y-1 font-sans">
                  <label className="text-[9px] font-black text-gray-300 ml-1 uppercase font-sans">
                    명의자
                  </label>
                  <input
                    value={formData.owner}
                    placeholder="이름 입력"
                    className="w-full p-4 bg-gray-50 rounded-2xl text-sm font-bold outline-none border-2 border-transparent focus:border-blue-100 font-sans"
                    onChange={(e) =>
                      setFormData({ ...formData, owner: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1 font-sans">
                  <label className="text-[9px] font-black text-gray-300 ml-1 uppercase font-sans">
                    통신사
                  </label>
                  <input
                    value={formData.provider}
                    placeholder="예: KT M모바일"
                    className="w-full p-4 bg-gray-50 rounded-2xl text-sm font-bold outline-none border-2 border-transparent focus:border-blue-100 font-sans"
                    onChange={(e) =>
                      setFormData({ ...formData, provider: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 font-sans">
                <div className="space-y-1 font-sans">
                  <label className="text-[9px] font-black text-gray-300 ml-1 uppercase font-sans">
                    요금제명
                  </label>
                  <input
                    value={formData.planName}
                    placeholder="요금제 입력"
                    className="w-full p-4 bg-gray-50 rounded-2xl text-sm font-bold outline-none font-sans"
                    onChange={(e) =>
                      setFormData({ ...formData, planName: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1 font-sans">
                  <label className="text-[9px] font-black text-gray-300 ml-1 uppercase font-sans">
                    월 요금
                  </label>
                  <input
                    value={formData.price}
                    placeholder="숫자만 입력"
                    className="w-full p-4 bg-gray-50 rounded-2xl text-sm font-bold outline-none font-sans"
                    onChange={(e) =>
                      setFormData({ ...formData, price: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="space-y-1 font-sans">
                <label className="text-[9px] font-black text-red-300 ml-1 uppercase font-sans">
                  할인 종료일
                </label>
                <input
                  value={formData.endDate}
                  type="date"
                  className="w-full p-4 bg-red-50/50 text-red-600 rounded-2xl text-sm font-black outline-none border-2 border-red-50 font-sans"
                  onChange={(e) =>
                    setFormData({ ...formData, endDate: e.target.value })
                  }
                />
              </div>

              {/* 사은품 목록 영역 */}
              {formData.benefitsList.map((benefit, bIdx) => (
                <div
                  key={benefit.id}
                  className="p-6 bg-purple-50 rounded-[2rem] border border-purple-100 shadow-inner mt-4 font-sans"
                >
                  <div className="flex justify-between items-center mb-4 border-b-2 border-purple-200">
                    <input
                      value={benefit.name}
                      placeholder="사은품 이름 (예: 신세계 상품권)"
                      className="flex-1 py-2 bg-transparent text-base font-black text-purple-700 outline-none font-sans"
                      onChange={(e) => {
                        const newB = [...formData.benefitsList];
                        newB[bIdx].name = e.target.value;
                        setFormData({ ...formData, benefitsList: newB });
                      }}
                    />
                    {/* 사은품 블록 삭제 버튼 (1개 초과일 때만 보임) */}
                    {formData.benefitsList.length > 1 && (
                      <button
                        onClick={() => {
                          const newB = [...formData.benefitsList];
                          newB.splice(bIdx, 1);
                          setFormData({ ...formData, benefitsList: newB });
                        }}
                        className="text-[10px] bg-red-100 text-red-500 px-2 py-1 rounded-lg font-black hover:bg-red-200 transition-colors font-sans ml-2 shrink-0"
                      >
                        삭제
                      </button>
                    )}
                  </div>
                  
                  <div className="space-y-3 font-sans">
                    {benefit.dates.map((d, dIdx) => (
                      <div
                        key={d.id}
                        className="flex gap-2 items-center font-sans"
                      >
                        <input
                          value={d.date}
                          type="date"
                          className="flex-1 p-4 border-2 border-white rounded-[1.2rem] text-xs bg-white font-bold outline-none shadow-sm font-sans"
                          onChange={(e) => {
                            const newB = [...formData.benefitsList];
                            newB[bIdx].dates[dIdx].date = e.target.value;
                            setFormData({ ...formData, benefitsList: newB });
                          }}
                        />
                        <button
                          onClick={() => removeDateRow(bIdx, dIdx)}
                          className="w-8 h-8 flex items-center justify-center bg-red-100 text-red-500 rounded-full font-bold hover:bg-red-200 active:scale-90 transition-all font-sans text-xs"
                        >
                          &times;
                        </button>
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={() => {
                      const newB = [...formData.benefitsList];
                      newB[bIdx].dates.push({
                        id: Date.now(),
                        date: '',
                        isReceived: false,
                      });
                      setFormData({ ...formData, benefitsList: newB });
                    }}
                    className="mt-4 text-[10px] bg-purple-600 text-white px-5 py-2 rounded-full font-black uppercase tracking-widest shadow-lg shadow-purple-100 font-sans"
                  >
                    + 날짜 추가
                  </button>
                </div>
              ))}
              
              {/* 💡 새로운 사은품 덩어리를 추가하는 버튼! */}
              <button
                onClick={() => {
                  const newB = [...formData.benefitsList];
                  newB.push({
                    id: Date.now(),
                    name: '',
                    dates: [{ id: Date.now() + 1, date: '', isReceived: false }],
                  });
                  setFormData({ ...formData, benefitsList: newB });
                }}
                className="w-full mt-2 p-4 border-2 border-dashed border-purple-300 text-purple-600 rounded-[2rem] font-black text-[11px] uppercase tracking-widest bg-transparent hover:bg-purple-50 transition-colors font-sans"
              >
                + 새로운 사은품 추가
              </button>
              
            </div>
            <div className="flex gap-4 mt-10 font-sans">
              <button
                onClick={closeModal}
                className="flex-1 p-5 bg-gray-50 text-gray-400 rounded-3xl font-black text-xs uppercase tracking-widest font-sans"
              >
                취소
              </button>
              <button
                onClick={saveLine}
                className="flex-1 p-5 bg-blue-600 text-white rounded-3xl font-black text-xs shadow-xl shadow-blue-100 uppercase tracking-widest font-sans active:bg-blue-700"
              >
                {editingId ? '수정 완료' : '회선 등록'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}