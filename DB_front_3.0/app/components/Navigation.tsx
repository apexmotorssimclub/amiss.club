'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

export default function Navigation() {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const getLinkClass = (path: string) => {
    const baseClass = "px-3 py-2 rounded-md font-medium transition-colors";
    
    // Определяем активность для каждого раздела отдельно
    let isActive = false;
    
    if (path === '/ac') {
      isActive = pathname.startsWith('/ac') && !pathname.startsWith('/acc');
    } else if (path === '/acc') {
      isActive = pathname.startsWith('/acc');
    } else {
      isActive = pathname === path;
    }
    
    if (isActive) {
      if (path === '/acc') {
        return `${baseClass} text-blue-400 bg-blue-900/30`;
      } else if (path === '/ac') {
        return `${baseClass} text-red-400 bg-red-900/30`;
      } else if (path === '/calendar') {
        return `${baseClass} text-purple-400 bg-purple-900/30`;
      } else if (path === '/about') {
        return `${baseClass} text-orange-400 bg-orange-900/30`;
      }
      return `${baseClass} text-white bg-gray-700`;
    }
    
    if (path === '/acc') {
      return `${baseClass} text-gray-300 hover:text-blue-400`;
    } else if (path === '/ac') {
      return `${baseClass} text-gray-300 hover:text-red-400`;
    } else if (path === '/calendar') {
      return `${baseClass} text-gray-300 hover:text-purple-400`;
    } else if (path === '/about') {
      return `${baseClass} text-gray-300 hover:text-orange-400`;
    }
    
    return `${baseClass} text-gray-300 hover:text-white`;
  };

  return (
    <nav className="bg-gray-800 shadow-2xl sticky top-0 z-50 border-b border-gray-700">
      <div className="max-w-full mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link href="/">
              <img src="/logo.svg" alt="AMSC Logo" className="w-12 h-12 sm:w-16 sm:h-16 cursor-pointer" />
            </Link>
          </div>
          
          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            {/* AC Dropdown */}
            <div className="relative group">
              <button className={`flex items-center space-x-1 ${pathname.startsWith('/ac') && !pathname.startsWith('/acc') ? 'text-red-400 bg-red-900/30' : 'text-gray-300 hover:text-red-400'} px-3 py-2 rounded-md font-medium`}>
                <span>AC</span>
                <i className="ri-arrow-down-s-line w-4 h-4 flex items-center justify-center"></i>
              </button>
              <div className="absolute top-full left-0 mt-2 w-48 bg-gray-800 shadow-xl rounded-lg py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 border border-gray-700">
                <Link href="/ac/live-timing" className={`block px-4 py-2 ${pathname === '/ac/live-timing' ? 'text-red-400 bg-red-900/50' : 'text-gray-300 hover:bg-red-900/50 hover:text-red-400'}`}>Лайв Тайминг</Link>
                <Link href="/ac/leaderboard" className={`block px-4 py-2 ${pathname === '/ac/leaderboard' ? 'text-red-400 bg-red-900/50' : 'text-gray-300 hover:bg-red-900/50 hover:text-red-400'}`}>Лидерборд</Link>
                <Link href="/ac/race-history" className={`block px-4 py-2 ${pathname === '/ac/race-history' ? 'text-red-400 bg-red-900/50' : 'text-gray-300 hover:bg-red-900/50 hover:text-red-400'}`}>История заездов</Link>
              </div>
            </div>
            
            {/* ACC Dropdown */}
            <div className="relative group">
              <button className={`flex items-center space-x-1 ${pathname.startsWith('/acc') ? 'text-blue-400 bg-blue-900/30' : 'text-gray-300 hover:text-blue-400'} px-3 py-2 rounded-md font-medium`}>
                <span>ACC</span>
                <i className="ri-arrow-down-s-line w-4 h-4 flex items-center justify-center"></i>
              </button>
              <div className="absolute top-full left-0 mt-2 w-48 bg-gray-800 shadow-xl rounded-lg py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 border border-gray-700">
                <Link href="/acc/leaderboard" className={`block px-4 py-2 ${pathname === '/acc/leaderboard' ? 'text-blue-400 bg-blue-900/50' : 'text-gray-300 hover:bg-blue-900/50 hover:text-blue-400'}`}>Лидерборд</Link>
                <Link href="/acc/race-history" className={`block px-4 py-2 ${pathname === '/acc/race-history' ? 'text-blue-400 bg-blue-900/50' : 'text-gray-300 hover:bg-blue-900/50 hover:text-blue-400'}`}>История заездов</Link>
              </div>
            </div>
            
            <Link href="/calendar" className={getLinkClass('/calendar')}>Календарь</Link>
            <Link href="/about" className={getLinkClass('/about')}>О нас</Link>
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="text-gray-300 hover:text-white p-2 rounded-md"
            >
              <i className={`${isMobileMenuOpen ? 'ri-close-line' : 'ri-menu-line'} w-6 h-6 flex items-center justify-center`}></i>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Menu */}
        <div className={`md:hidden ${isMobileMenuOpen ? 'block' : 'hidden'} pb-4`}>
          <div className="space-y-2">
            {/* AC Section */}
            <div className="border-t border-gray-700 pt-4">
              <div className="px-3 py-2 text-sm font-medium text-red-400 uppercase tracking-wider">
                Assetto Corsa
              </div>
              <Link 
                href="/ac/live-timing" 
                className={`block px-6 py-2 text-sm ${pathname === '/ac/live-timing' ? 'text-red-400 bg-red-900/30' : 'text-gray-300 hover:text-red-400'}`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Лайв Тайминг
              </Link>
              <Link 
                href="/ac/leaderboard" 
                className={`block px-6 py-2 text-sm ${pathname === '/ac/leaderboard' ? 'text-red-400 bg-red-900/30' : 'text-gray-300 hover:text-red-400'}`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Лидерборд
              </Link>
              <Link 
                href="/ac/race-history" 
                className={`block px-6 py-2 text-sm ${pathname === '/ac/race-history' ? 'text-red-400 bg-red-900/30' : 'text-gray-300 hover:text-red-400'}`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                История заездов
              </Link>
            </div>

            {/* ACC Section */}
            <div className="border-t border-gray-700 pt-4">
              <div className="px-3 py-2 text-sm font-medium text-blue-400 uppercase tracking-wider">
                Assetto Corsa Competizione
              </div>
              <Link 
                href="/acc/leaderboard" 
                className={`block px-6 py-2 text-sm ${pathname === '/acc/leaderboard' ? 'text-blue-400 bg-blue-900/30' : 'text-gray-300 hover:text-blue-400'}`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Лидерборд
              </Link>
              <Link 
                href="/acc/race-history" 
                className={`block px-6 py-2 text-sm ${pathname === '/acc/race-history' ? 'text-blue-400 bg-blue-900/30' : 'text-gray-300 hover:text-blue-400'}`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                История заездов
              </Link>
            </div>

            {/* Other Links */}
            <div className="border-t border-gray-700 pt-4 space-y-1">
              <Link 
                href="/calendar" 
                className={`block px-3 py-2 text-sm ${pathname === '/calendar' ? 'text-purple-400 bg-purple-900/30' : 'text-gray-300 hover:text-purple-400'}`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Календарь
              </Link>
              <Link 
                href="/about" 
                className={`block px-3 py-2 text-sm ${pathname === '/about' ? 'text-orange-400 bg-orange-900/30' : 'text-gray-300 hover:text-orange-400'}`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                О нас
              </Link>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
