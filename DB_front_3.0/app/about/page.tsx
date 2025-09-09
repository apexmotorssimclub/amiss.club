
'use client';
import Link from 'next/link';
import Navigation from '../components/Navigation';

export default function About() {
  return (
    <div className="min-h-screen bg-gray-900">
      <Navigation />

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Hero секция */}
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold text-white mb-6">Apex Motors Sim Club</h1>
          <p className="text-2xl text-gray-400 mb-8">Профессиональное сообщество любителей автомобильных симуляторов</p>
          <div className="w-24 h-1 bg-gradient-to-r from-orange-500 to-red-500 mx-auto"></div>
        </div>

        <div className="grid lg:grid-cols-2 gap-12 mb-16">
          {/* О нас */}
          <div className="bg-gray-800 rounded-xl shadow-2xl p-8 border border-gray-700">
            <div className="flex items-center mb-6">
              <div className="w-12 h-12 bg-gradient-to-r from-orange-500 to-red-500 rounded-lg flex items-center justify-center mr-4">
                <i className="ri-trophy-line text-white w-6 h-6 flex items-center justify-center"></i>
              </div>
              <h2 className="text-3xl font-bold text-white">О нашем клубе</h2>
            </div>
            <div className="space-y-4 text-gray-300 leading-relaxed">
              <p>
                <strong className="text-white">Apex Motors Sim Club</strong> — это дружное сообщество энтузиастов автосимуляторов, 
                объединенных страстью к виртуальным гонкам и стремлением к совершенству на трассе.
              </p>
              <p>
                Мы организуем регулярные чемпионаты, турниры и дружеские заезды в <strong className="text-red-400">Assetto Corsa</strong> и 
                <strong className="text-green-400"> Assetto Corsa Competizione</strong>, создавая атмосферу настоящего 
                спортивного азарта и честной конкуренции.
              </p>
              <p>
                Наше сообщество открыто для пилотов любого уровня — от новичков, делающих первые шаги в мире симрейсинга, 
                до опытных гонщиков, готовых бороться за звание чемпиона.
              </p>
              <p>
                Присоединяйтесь к нам и станьте частью большой семьи, где каждый найдет единомышленников, 
                поддержку и возможность развиваться как пилот!
              </p>
            </div>
          </div>

          {/* Что мы предлагаем */}
          <div className="bg-gray-800 rounded-xl shadow-2xl p-8 border border-gray-700">
            <div className="flex items-center mb-6">
              <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center mr-4">
                <i className="ri-star-line text-white w-6 h-6 flex items-center justify-center"></i>
              </div>
              <h2 className="text-3xl font-bold text-white">Что мы предлагаем</h2>
            </div>
            <div className="space-y-4">
              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-orange-500 rounded-lg flex items-center justify-center flex-shrink-0 mt-1">
                  <i className="ri-check-line text-white w-4 h-4 flex items-center justify-center"></i>
                </div>
                <div>
                  <h3 className="text-white font-semibold mb-1">Регулярные чемпионаты</h3>
                  <p className="text-gray-400 text-sm">Сезонные турниры с призами и Кубками</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-orange-500 rounded-lg flex items-center justify-center flex-shrink-0 mt-1">
                  <i className="ri-check-line text-white w-4 h-4 flex items-center justify-center"></i>
                </div>
                <div>
                  <h3 className="text-white font-semibold mb-1">Дружеские заезды</h3>
                  <p className="text-gray-400 text-sm">Гонки и чемпионаты для всех уровней</p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-orange-500 rounded-lg flex items-center justify-center flex-shrink-0 mt-1">
                  <i className="ri-check-line text-white w-4 h-4 flex items-center justify-center"></i>
                </div>
                <div>
                  <h3 className="text-white font-semibold mb-1">Профессиональные сервера</h3>
                  <p className="text-gray-400 text-sm">Качественное оборудование и стабильное соединение</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-orange-500 rounded-lg flex items-center justify-center flex-shrink-0 mt-1">
                  <i className="ri-check-line text-white w-4 h-4 flex items-center justify-center"></i>
                </div>
                <div>
                  <h3 className="text-white font-semibold mb-1">Активное сообщество</h3>
                  <p className="text-gray-400 text-sm">Общение, советы и поддержка 24/7</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Социальные сети */}
        <div className="bg-gray-800 rounded-xl shadow-2xl p-8 border border-gray-700">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-white mb-4">Присоединяйтесь к нам</h2>
            <p className="text-gray-400">Выберите удобную платформу для общения и участия в жизни клуба</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-6">
            {/* Менеджер ТГ */}
            <a
              href="https://t.me/amsimclub_team"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-gradient-to-br from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 rounded-xl p-6 text-center transition-all duration-300 transform hover:scale-105 cursor-pointer group"
            >
              <div className="w-16 h-16 bg-white/20 rounded-xl flex items-center justify-center mx-auto mb-4 group-hover:bg-white/30 transition-colors">
                <i className="ri-telegram-line text-3xl text-white w-8 h-8 flex items-center justify-center"></i>
              </div>
              <h3 className="text-white font-semibold mb-2">Менеджер</h3>
              <p className="text-blue-100 text-sm">@amsimclub_team</p>
            </a>

            {/* Группа ТГ */}
            <a
              href="https://t.me/amsimclub"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-gradient-to-br from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 rounded-xl p-6 text-center transition-all duration-300 transform hover:scale-105 cursor-pointer group"
            >
              <div className="w-16 h-16 bg-white/20 rounded-xl flex items-center justify-center mx-auto mb-4 group-hover:bg-white/30 transition-colors">
                <i className="ri-group-line text-3xl text-white w-8 h-8 flex items-center justify-center"></i>
              </div>
              <h3 className="text-white font-semibold mb-2">Группа ТГ</h3>
              <p className="text-blue-100 text-sm">@amsimclub</p>
            </a>

            {/* Чат ТГ */}
            <a
              href="https://t.me/amsimchat"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-gradient-to-br from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 rounded-xl p-6 text-center transition-all duration-300 transform hover:scale-105 cursor-pointer group"
            >
              <div className="w-16 h-16 bg-white/20 rounded-xl flex items-center justify-center mx-auto mb-4 group-hover:bg-white/30 transition-colors">
                <i className="ri-chat-3-line text-3xl text-white w-8 h-8 flex items-center justify-center"></i>
              </div>
              <h3 className="text-white font-semibold mb-2">Чат ТГ</h3>
              <p className="text-blue-100 text-sm">@amsimchat</p>
            </a>

            {/* Дискорд */}
            <a
              href="https://discord.com/invite/gcurzkqVJB"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-gradient-to-br from-indigo-600 to-purple-700 hover:from-indigo-500 hover:to-purple-600 rounded-xl p-6 text-center transition-all duration-300 transform hover:scale-105 cursor-pointer group"
            >
              <div className="w-16 h-16 bg-white/20 rounded-xl flex items-center justify-center mx-auto mb-4 group-hover:bg-white/30 transition-colors">
                <i className="ri-discord-line text-3xl text-white w-8 h-8 flex items-center justify-center"></i>
              </div>
              <h3 className="text-white font-semibold mb-2">Discord</h3>
              <p className="text-indigo-100 text-sm">Голосовые каналы и координация</p>
            </a>

            {/* Симгрид */}
            <a
              href="https://www.thesimgrid.com/communities/apex-motors-sim-club"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-gradient-to-br from-green-600 to-emerald-700 hover:from-green-500 hover:to-emerald-600 rounded-xl p-6 text-center transition-all duration-300 transform hover:scale-105 cursor-pointer group"
            >
              <div className="w-16 h-16 bg-white/20 rounded-xl flex items-center justify-center mx-auto mb-4 group-hover:bg-white/30 transition-colors">
                <i className="ri-gamepad-line text-3xl text-white w-8 h-8 flex items-center justify-center"></i>
              </div>
              <h3 className="text-white font-semibold mb-2">SimGrid</h3>
              <p className="text-green-100 text-sm">Официальные турниры</p>
            </a>
          </div>
        </div>

        {/* Статистика */}
        <div className="grid md:grid-cols-4 gap-6 mt-16">
          <div className="bg-gradient-to-br from-red-900/30 to-red-800/30 rounded-xl p-6 text-center border border-red-700/30">
            <div className="text-4xl font-bold text-red-400 mb-2">150+</div>
            <div className="text-gray-300">Активных участников</div>
          </div>
          <div className="bg-gradient-to-br from-green-900/30 to-green-800/30 rounded-xl p-6 text-center border border-green-700/30">
            <div className="text-4xl font-bold text-green-400 mb-2">20+</div>
            <div className="text-gray-300">Этапов различных чемпионатов</div>
          </div>
          <div className="bg-gradient-to-br from-blue-900/30 to-blue-800/30 rounded-xl p-6 text-center border border-blue-700/30">
            <div className="text-4xl font-bold text-blue-400 mb-2">1000+</div>
            <div className="text-gray-300">Игровых сессий</div>
          </div>
          <div className="bg-gradient-to-br from-purple-900/30 to-purple-800/30 rounded-xl p-6 text-center border border-purple-700/30">
            <div className="text-4xl font-bold text-purple-400 mb-2">1+</div>
            <div className="text-gray-300">Года существования</div>
          </div>
        </div>
      </div>
    </div>
  );
}
