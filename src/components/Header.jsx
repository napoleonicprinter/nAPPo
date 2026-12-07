import React, { useState, useRef, useEffect, useMemo, lazy, Suspense } from 'react';
import { createPortal } from 'react-dom';
import { registerPlugin, Capacitor } from '@capacitor/core';
import {
    Map, List, Navigation, MapPin, Settings, Calendar, Filter, Ticket,
    ShoppingCart, UserCircle, Menu, X, Search, Smartphone, Sun, Moon,
    LogOut, Newspaper, Tablet, Monitor, Star, Download, Upload, Layers, CloudDownload, FileText, Share2
} from 'lucide-react';
import { useAppContext, useBackHandler, EUROPEAN_CAPITALS, isPaidVersion } from '../context/AppContext';
import { CATEGORY_ORDER } from '../constants/categoryOrder';
import CustomCategorySelect from './CustomCategorySelect';
import CustomSimpleSelect from './CustomSimpleSelect';
import SignificanceFilter from './SignificanceFilter';
import YearFilter from './YearFilter';
import CommanderFilter from './CommanderFilter';
import BelligerentFilter from './BelligerentFilter';
import ArcFilter from './ArcFilter';
import ServiceSheetFilter from './ServiceSheetFilter';
import FloatingViewToggle from './FloatingViewToggle';
import './Header.css';
import { HELP_ITEMS } from '../data/helpData';

const AuthModal = lazy(() => import('./AuthModal'));
const EventsModal = lazy(() => import('./EventsModal'));
const FiltersModal = lazy(() => import('./FiltersModal'));
const NewsModal = lazy(() => import('./NewsModal'));
const CalendarView = lazy(() => import('./CalendarView'));
const ShoppingView = lazy(() => import('./ShoppingView'));
const ServiceSheetsModal = lazy(() => import('./ServiceSheetsModal'));
const preloadShareModal = () => import('./ShareModal');
const ShareModal = lazy(preloadShareModal);

// Register the custom native plugin we created in MainActivity.java
const Review = registerPlugin('Review');

const Header = () => {
    const {
        availableYears, setFilterYear,
        view, setView,
        filterCategory, setFilterCategory,
        locationMode, handleLocationSelect,
        filterRadius, setFilterRadius,
        currentUser, logout, deleteCurrentUser,
        newSitesDays, setNewSitesDays,
        clusterRadius, setClusterRadius,
        showOnlyNew, setShowOnlyNew,
        filterWithMaps,
        developerMode, setDeveloperMode,
        allSites, sites,
        theme, setTheme, toggleTheme,
        mapStyle, setMapStyle,
        categoryCounts,
        isFiltered, isModalFiltered, clearAllFilters,
        filterSearch, filterCountry, filterCoalition, filterCampaign, filterVisited,
        // Emulation states from Context
        previewDevice, setPreviewDevice,
        getPortalContainer,
        activeMapOverlays, clearMapOverlays,
        showAuth, setShowAuth, setAuthMessage,
        setSelectedHelpItem,
        filterYear, filterCommander, filterBelligerent,
        exportUserData, importUserData,
        setShowUpdateSitesModal,
        showEvents, setShowEvents, setHistoryNavState,
        filterSignificance, filterMonth, showArcOnly,
        showServiceSheetsModal, setShowServiceSheetsModal
    } = useAppContext();

    // --- FIX: Ensure these local states are defined ---
    const [showSettings, setShowSettings] = useState(false);
    const [showNews, setShowNews] = useState(false);
    const [showShare, setShowShare] = useState(false);
    const [showFilters, setShowFilters] = useState(false);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [showShoppingView, setShowShoppingView] = useState(false);
    const [showCalendarView, setShowCalendarView] = useState(false);
    const [showHelpDropdown, setShowHelpDropdown] = useState(false); // Toggle for dropdown
    const [importStatus, setImportStatus] = useState('');
    const fileInputRef = useRef(null);

    const handleFileUpload = (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            const content = event.target.result;
            const res = importUserData(content);
            if (res.success) {
                setImportStatus(`✅ ${res.message}`);
            } else {
                setImportStatus(`❌ ${res.message}`);
            }
            setTimeout(() => setImportStatus(''), 6000);
        };
        reader.readAsText(file);
        e.target.value = '';
    };

    // Mobile back/undo button handlers
    useBackHandler('headerSettings', showSettings, () => setShowSettings(false), 30);
    useBackHandler('headerEvents', showEvents, () => { setShowEvents(false); if (setHistoryNavState) setHistoryNavState(null); }, 30);
    useBackHandler('headerNews', showNews, () => setShowNews(false), 30);
    useBackHandler('headerFilters', showFilters, () => setShowFilters(false), 30);
    useBackHandler('headerShopping', showShoppingView, () => setShowShoppingView(false), 30);
    useBackHandler('headerCalendar', showCalendarView, () => setShowCalendarView(false), 30);
    useBackHandler('headerServiceSheets', showServiceSheetsModal, () => setShowServiceSheetsModal(false), 30);
    useBackHandler('headerMenu', isMenuOpen, () => setIsMenuOpen(false), 25);
    useBackHandler('headerDeleteConfirm', showDeleteConfirm, () => setShowDeleteConfirm(false), 35);
    useBackHandler('headerHelpDropdown', showHelpDropdown, () => setShowHelpDropdown(false), 25);

    const showBattleFilters = useMemo(() => {
        if (!Array.isArray(filterCategory) || filterCategory.length === 0) return false;
        const battleCategories = ['Battle site', 'Naval battle', 'Battle landmark'];
        return filterCategory.every(cat => battleCategories.includes(cat));
    }, [filterCategory]);

    const menuRef = useRef(null);
    const toggleRef = useRef(null);

    // Logic to handle Device Emulation
    const handleDeviceToggle = (deviceType) => {
        setPreviewDevice(deviceType);
        if (deviceType === 'desktop') {
            setView('map'); // Return to normal map
        } else {
            setView('preview'); // Switch to DevicePreviewer component
        }
    };

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (isMenuOpen && menuRef.current && !menuRef.current.contains(event.target) &&
                toggleRef.current && !toggleRef.current.contains(event.target)) {
                setIsMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isMenuOpen]);

    const { newsData, storeUrl } = useAppContext();
    const recentNewsCount = useMemo(() => {
        if (!newsData) return 0;
        const now = new Date();
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(now.getDate() - 6);
        return newsData.filter(item => new Date(item.date) >= sevenDaysAgo).length;
    }, [newsData]);

    const categories = useMemo(() => {
        const uniqCategories = Array.from(new Set(allSites.map(s => s.category)));
        const ordered = CATEGORY_ORDER.filter(c => uniqCategories.includes(c));
        const remaining = uniqCategories.filter(c => !CATEGORY_ORDER.includes(c));
        return ["Today's Battle", ...ordered, ...remaining];
    }, [allSites]);

    const handleViewChange = (newView) => {
        if (newView === 'calendar') setShowCalendarView(true);
        else if (newView === 'shopping') setShowShoppingView(true);
        else setView(newView);
        setIsMenuOpen(false);
    };

    // Helper for Dev Button Styling
    const devBtnStyle = (active) => ({
        flex: 1,
        display: 'flex',
        justifyContent: 'center',
        padding: '8px 0',
        borderRadius: '6px',
        border: '1px solid var(--border-color)',
        backgroundColor: active ? 'var(--accent-primary)' : 'transparent',
        color: active ? '#000' : 'var(--text-primary)',
        cursor: 'pointer',
        transition: '0.2s'
    });

    const handleRateApp = async () => {
        if (Capacitor.isNativePlatform()) {
            try {
                await Review.requestReview();
            } catch (error) {
                console.error('In-App Review failed', error);
            }
        } else {
            // Fallback for web/PWA
            window.open('https://play.google.com/store/apps/details?id=com.nappo.trails.app', '_blank');
        }
    };

    const totalSitesCount = allSites?.length || 0;
    const isSitesFiltered = Boolean(
        (totalSitesCount > 0 && sites && sites.length < totalSitesCount) ||
        (Array.isArray(filterCategory) && filterCategory.length > 0) ||
        isFiltered ||
        isModalFiltered
    );

    return (
        <header className="app-header glass-header">
            <div className="header-brand">
                <div className="header-brand-left" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <img src="./assets/NT_logo.png" alt="Logo" className="header-logo" />
                    <div className="sites-count-badge glass-panel">
                        <span
                            className={`count-number ${isSitesFiltered ? 'is-filtered' : ''}`}
                            style={{ color: isSitesFiltered ? '#ff4444' : (theme === 'light' ? '#0969da' : '#58a6ff') }}
                        >
                            {sites.length}
                        </span>
                        <span className="count-label">sites</span>
                    </div>
                </div>

                {/* Mobile Header Actions (Same row as logo & counter) */}
                <div className="mobile-header-actions hide-on-desktop">
                    <button className="mobile-header-btn glass-panel" onClick={() => setShowEvents(true)} title="Today in History">
                        <Calendar size={26} />
                    </button>
                    <FloatingViewToggle className="mobile-header-btn" iconSize={26} />
                    <button
                        ref={toggleRef}
                        className={`mobile-menu-toggle glass-panel ${showSettings ? 'menu-open' : ''}`}
                        onClick={() => setShowSettings(!showSettings)}
                    >
                        {showSettings ? <X size={28} /> : <Settings size={28} />}
                    </button>
                </div>
            </div>



            <div className="filters-group">
                <div className="filters-line desktop-only hide-in-mobile-tablet">
                    <div className="desktop-only" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', position: 'relative' }}>
                        {/* PC HELP TAG - Added here */}
                        <div className="desktop-only" style={{ display: 'flex', alignItems: 'center' }}>
                            <CustomSimpleSelect
                                options={[
                                    ...HELP_ITEMS.map(item => ({ value: item.id, label: item.title }))
                                ]}
                                value="none"
                                onChange={(val) => {
                                    const item = HELP_ITEMS.find(i => i.id === val);
                                    if (item) setSelectedHelpItem(item);
                                }}
                                placeholder="Help (?)"
                                menuClassName="custom-select-menu"
                            />
                        </div>

                        {/* PC DROPDOWN LIST */}
                        {showHelpDropdown && (
                            <div className="custom-select-dropdown glass-panel animate-fade-in"
                                style={{ position: 'absolute', top: '45px', left: 0, zIndex: 1000, minWidth: '180px' }}>
                                {HELP_ITEMS.map((item) => (
                                    <div key={item.id} className="custom-select-option"
                                        onClick={() => {
                                            console.log("Selected Item:", item); // Add this to debug
                                            setSelectedHelpItem(item); // Opens the help card
                                            setShowHelpDropdown(false); // Closes this list
                                        }}>
                                        {item.title}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                    <div className="location-toggle-group">
                        <CustomSimpleSelect
                            options={[{ value: 'none', label: 'Location...' }, { value: 'geo', label: '⮞ My GPS Location' }, { value: 'manual', label: '✏️ Manual Entry' }, ...EUROPEAN_CAPITALS.map(c => ({ value: c.name, label: c.name }))]}
                            value={locationMode}
                            onChange={handleLocationSelect}
                            searchable={true}
                            menuClassName="location-dropdown-menu"
                        />
                    </div>
                    <div className="desktop-filters custom-desktop-layout">

                        {locationMode !== 'none' && (
                            <div className="desktop-only">
                                <CustomSimpleSelect
                                    options={[
                                        { value: 'all', label: 'All Areas' },
                                        { value: '1', label: '1 km' },
                                        { value: '5', label: '5 km' },
                                        { value: '10', label: '10 km' },
                                        { value: '25', label: '25 km' },
                                        { value: '50', label: '50 km' },
                                        { value: '100', label: '100 km' },
                                        { value: '250', label: '250 km' },
                                        { value: '500', label: '500 km' },
                                    ]}
                                    value={filterRadius}
                                    onChange={setFilterRadius}
                                />
                            </div>
                        )}
                        <div className="desktop-only" style={{ display: 'flex', alignItems: 'center' }}>
                            <CustomCategorySelect categories={categories} value={filterCategory} onChange={setFilterCategory} categoryCounts={categoryCounts} />
                        </div>
                        <div className="desktop-only" style={{ display: 'flex', alignItems: 'center' }}>
                            <SignificanceFilter />
                        </div>

                        {/* Logic: Only show if selected categories consist exclusively of battle categories (Battle site, Naval battle, Battle landmark) and NO non-battle categories */}
                        {showBattleFilters && (
                            <>
                                <YearFilter className={`desktop-year-filter ${filterYear !== 'all' ? 'filters-active-red' : ''}`} />
                                <CommanderFilter className={`desktop-commander-filter ${filterCommander !== 'all' ? 'filters-active-red' : ''}`} />
                                <BelligerentFilter className={`desktop-belligerent-filter ${filterBelligerent !== 'all' ? 'filters-active-red' : ''}`} />
                                <ArcFilter className="desktop-arc-filter" />
                            </>
                        )}

                        {isPaidVersion && (
                            <div className="desktop-only" style={{ display: 'flex', alignItems: 'center' }}>
                                <ServiceSheetFilter />
                            </div>
                        )}

                        {isFiltered && <button className="desktop-clear-filters glass-panel" onClick={clearAllFilters}>Clear All</button>}
                        {activeMapOverlays && activeMapOverlays.length > 0 && <button className="desktop-clear-filters glass-panel filters-active-red" onClick={clearMapOverlays}>Close Maps</button>}

                        <div className="desktop-only" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            <button className={`custom-select-trigger filter-select glass-panel
                                ${showFilters ? 'active' : ''}
                                ${isModalFiltered ? 'filters-active-red' : ''}`}
                                onClick={() => { setShowFilters(!showFilters); setIsMenuOpen(false); }} style={{ justifyContent: 'center', height: '40px', padding: '0 10px', minWidth: 'auto' }}>
                                <div className="custom-select-value" style={{ gap: '4px' }}>
                                    <Filter size={16} />
                                    <span>Filters</span>
                                </div>
                            </button>

                            <button className="custom-select-trigger filter-select glass-panel" onClick={() => { setShowNews(true); }} style={{ justifyContent: 'center', height: '40px', padding: '0 10px', minWidth: 'auto' }}>
                                <div className="custom-select-value" style={{ gap: '4px' }}>
                                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                                        <Newspaper size={16} />
                                        {recentNewsCount > 0 && (
                                            <span className="news-badge">{recentNewsCount}</span>
                                        )}
                                    </div>
                                    <span>News</span>
                                </div>
                            </button>

                            <button className={`custom-select-trigger filter-select glass-panel ${view === 'shopping' ? 'active' : ''}`} onClick={() => handleViewChange('shopping')} style={{ justifyContent: 'center', height: '40px', padding: '0 10px', minWidth: 'auto' }}>
                                <div className="custom-select-value" style={{ gap: '4px' }}>
                                    <ShoppingCart size={16} />
                                    <span>Market</span>
                                </div>
                            </button>

                            <button className={`custom-select-trigger filter-select glass-panel ${view === 'calendar' ? 'active' : ''}`} onClick={() => handleViewChange('calendar')} style={{ justifyContent: 'center', height: '40px', padding: '0 10px', minWidth: 'auto' }}>
                                <div className="custom-select-value" style={{ gap: '4px' }}>
                                    <Ticket size={16} />
                                    <span>Events</span>
                                </div>
                            </button>

                            <button className={`custom-select-trigger filter-select glass-panel ${showShare ? 'active' : ''}`} onMouseEnter={preloadShareModal} onFocus={preloadShareModal} onClick={() => setShowShare(true)} style={{ justifyContent: 'center', height: '40px', padding: '0 10px', minWidth: 'auto' }} title="Share nAPPo Trails">
                                <div className="custom-select-value" style={{ gap: '4px' }}>
                                    <Share2 size={16} />
                                    <span>Share</span>
                                </div>
                            </button>
                        </div>
                    </div>
                </div>

                <div className="mobile-overlay-filters">
                    {/* HELP TAG - Using the same logic as Location/Category to fix spacing and layering */}
                    <div className="mobile-tag-filter" style={{ minWidth: 'max-content' }}>
                        <CustomSimpleSelect
                            options={[
                                ...HELP_ITEMS.map(item => ({ value: item.id, label: item.title }))
                            ]}
                            value="none"
                            onChange={(val) => {
                                const item = HELP_ITEMS.find(i => i.id === val);
                                if (item) setSelectedHelpItem(item);
                            }}
                            placeholder="Help (?)"
                            menuClassName="custom-select-menu"
                        />
                    </div>
                    <div className="mobile-tag-filter" style={{ minWidth: 'max-content' }}>
                        <CustomSimpleSelect
                            options={[{ value: 'none', label: 'Location...' }, { value: 'geo', label: '⮞ My GPS Location' }, { value: 'manual', label: '✏️ Manual Entry' }, ...EUROPEAN_CAPITALS.map(c => ({ value: c.name, label: c.name }))]}
                            value={locationMode}
                            onChange={handleLocationSelect}
                            searchable={true}
                            menuClassName="location-dropdown-menu"
                        />
                    </div>
                    {locationMode !== 'none' && (
                        <div className="mobile-tag-filter" style={{ minWidth: 'max-content' }}>
                            <CustomSimpleSelect
                                options={[
                                    { value: 'all', label: 'All Areas' },
                                    { value: '1', label: '1 km' },
                                    { value: '5', label: '5 km' },
                                    { value: '10', label: '10 km' },
                                    { value: '25', label: '25 km' },
                                    { value: '50', label: '50 km' },
                                    { value: '100', label: '100 km' },
                                    { value: '250', label: '250 km' },
                                    { value: '500', label: '500 km' },
                                ]}
                                value={filterRadius}
                                onChange={setFilterRadius}
                            />
                        </div>
                    )}
                    <div className="mobile-tag-filter" style={{ minWidth: 'max-content' }}>
                        <CustomCategorySelect categories={categories} value={filterCategory} onChange={setFilterCategory} categoryCounts={categoryCounts} />
                    </div>
                    <SignificanceFilter className="mobile-tag-filter" />

                    {/* Logic: Only show if selected categories consist exclusively of battle categories (Battle site, Naval battle, Battle landmark) and NO non-battle categories */}
                    {showBattleFilters && (
                        <>
                            <YearFilter
                                className={`mobile-tag-filter year-filter-mobile ${filterYear !== 'all' ? 'filters-active-red' : ''}`}
                            />
                            <CommanderFilter
                                className={`mobile-tag-filter mobile-commander-filter ${filterCommander !== 'all' ? 'filters-active-red' : ''}`}
                            />
                            <BelligerentFilter
                                className={`mobile-tag-filter mobile-belligerent-filter ${filterBelligerent !== 'all' ? 'filters-active-red' : ''}`}
                            />
                            <ArcFilter
                                className="mobile-tag-filter mobile-arc-filter"
                            />
                        </>
                    )}

                    {activeMapOverlays && activeMapOverlays.length > 0 && (
                        <div className="mobile-tag-filter" style={{ minWidth: 'max-content' }}>
                            <button
                                className="custom-select-trigger mobile-icon-btn glass-panel filters-active-red"
                                onClick={clearMapOverlays}
                                style={{ justifyContent: 'center', height: '40px', padding: '0 12px' }}
                                title="Close active battle maps"
                            >
                                <div className="custom-select-value" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <Layers size={16} />
                                    <span>Close Maps</span>
                                </div>
                            </button>
                        </div>
                    )}

                    <div className="mobile-tag-filter">
                        <div className="custom-select-container">
                            <button className={`custom-select-trigger mobile-icon-btn glass-panel ${showFilters ? 'active' : ''} ${isModalFiltered ? 'filters-active-red' : ''}`} onClick={() => { setShowFilters(!showFilters); setIsMenuOpen(false); }} style={{ justifyContent: 'center' }}>
                                <div className="custom-select-value" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <Filter size={16} />
                                    <span>Filters</span>
                                </div>
                            </button>
                        </div>
                    </div>
                    {isPaidVersion && (
                        <div className="mobile-tag-filter" style={{ minWidth: 'max-content' }}>
                            <ServiceSheetFilter />
                        </div>
                    )}
                    <div className="mobile-tag-filter">
                        <div className="custom-select-container">
                            <button className="custom-select-trigger mobile-icon-btn glass-panel" onClick={() => { setShowNews(true); }} style={{ justifyContent: 'center' }}>
                                <div className="custom-select-value" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                                        <Newspaper size={16} />
                                        {recentNewsCount > 0 && (
                                            <span className="news-badge">{recentNewsCount}</span>
                                        )}
                                    </div>
                                    <span>News</span>
                                </div>
                            </button>
                        </div>
                    </div>
                    <div className="mobile-tag-filter">
                        <div className="custom-select-container">
                            <button className={`custom-select-trigger mobile-icon-btn glass-panel ${view === 'shopping' ? 'active' : ''}`} onClick={() => handleViewChange('shopping')} style={{ justifyContent: 'center' }}>
                                <div className="custom-select-value" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <ShoppingCart size={16} />
                                    <span>Market</span>
                                </div>
                            </button>
                        </div>
                    </div>
                    <div className="mobile-tag-filter">
                        <div className="custom-select-container">
                            <button className={`custom-select-trigger mobile-icon-btn glass-panel ${view === 'calendar' ? 'active' : ''}`} onClick={() => handleViewChange('calendar')} style={{ justifyContent: 'center' }}>
                                <div className="custom-select-value" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <Ticket size={16} />
                                    <span>Events</span>
                                </div>
                            </button>
                        </div>
                    </div>
                    <div className="mobile-tag-filter">
                        <div className="custom-select-container">
                            <button className={`custom-select-trigger mobile-icon-btn glass-panel ${showShare ? 'active' : ''}`} onTouchStart={preloadShareModal} onMouseEnter={preloadShareModal} onClick={() => setShowShare(true)} style={{ justifyContent: 'center' }} title="Share nAPPo Trails">
                                <div className="custom-select-value" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <Share2 size={16} />
                                    <span>Share</span>
                                </div>
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Settings Dropdown */}
            <div ref={menuRef} className={`header-controls desktop-only hide-in-mobile-tablet ${showSettings ? 'mobile-open' : ''}`}>
                <div className="header-actions">
                    <button className="desktop-header-btn glass-panel" onClick={() => setShowEvents(true)}><Calendar size={20} /></button>
                    <FloatingViewToggle className="desktop-header-btn" />
                    <button
                        className={`desktop-header-btn glass-panel ${showSettings ? 'menu-open' : ''}`}
                        onClick={() => setShowSettings(!showSettings)}
                    >
                        {showSettings ? <X size={24} /> : <Settings size={24} />}
                    </button>
                </div>
                <div className="settings-wrapper">
                    {/* The trigger button is already outside, so we just portal the drawer */}
                    {typeof document !== 'undefined' && createPortal(
                        <>
                            {/* Dimmed Backdrop */}
                            <div
                                className={`settings-drawer-backdrop ${showSettings ? 'open' : ''}`}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setShowSettings(false);
                                }}
                            />

                            {/* Slide-out Drawer */}
                            <div className={`settings-drawer ${showSettings ? 'open' : ''}`}>
                                <div className="settings-drawer-header">
                                    <h3>
                                        <Settings size={20} />
                                        Settings
                                    </h3>
                                    <button
                                        className="settings-drawer-close"
                                        onClick={() => setShowSettings(false)}
                                        title="Close"
                                    >
                                        <X size={18} strokeWidth={2.5} color="white" />
                                    </button>
                                </div>

                                <div className="settings-drawer-content" style={{ paddingBottom: '2rem' }}>
                                    <div className="settings-section" style={{ marginBottom: '0.8rem' }}>
                                        {currentUser ? (
                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderRadius: '8px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                    <UserCircle size={20} style={{ color: 'var(--accent-primary)' }} />
                                                    <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>Hello, "{currentUser.username || currentUser.displayName || currentUser.email || 'User'}"</span>
                                                </div>
                                                <button
                                                    onClick={() => { logout(); }}
                                                    className="glass-panel"
                                                    style={{ padding: '4px 10px', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', cursor: 'pointer' }}
                                                >
                                                    <LogOut size={14} /> Sign Out
                                                </button>
                                            </div>
                                        ) : (
                                            <button
                                                onClick={() => { setShowAuth(true); setShowSettings(false); }}
                                                className="btn-outline"
                                                style={{ width: '100%', display: 'flex', justifyContent: 'center', gap: '8px', alignItems: 'center' }}
                                            >
                                                <UserCircle size={18} />
                                                Sign In
                                            </button>
                                        )}
                                    </div>

                                    {/* BACKUP & RESTORE SECTION */}
                                    <div className="settings-section" style={{ marginBottom: '0.3rem', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '0.4rem' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                                            <h3 style={{ margin: 0 }}>Backup & Sync</h3>
                                            <button
                                                onClick={() => {
                                                    const backupHelp = HELP_ITEMS.find(i => i.id === 'backup');
                                                    if (backupHelp) {
                                                        setSelectedHelpItem(backupHelp);
                                                    }
                                                }}
                                                title="Backup & Sync Help"
                                                style={{
                                                    background: 'rgba(255,255,255,0.12)',
                                                    border: '1px solid var(--border-color)',
                                                    borderRadius: '50%',
                                                    width: '20px',
                                                    height: '20px',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    cursor: 'pointer',
                                                    fontSize: '0.75rem',
                                                    fontWeight: 'bold',
                                                    color: 'var(--text-primary)',
                                                    padding: 0,
                                                    lineHeight: 1
                                                }}
                                            >
                                                ?
                                            </button>
                                        </div>

                                        <div style={{ display: 'flex', gap: '8px' }}>
                                            <button
                                                onClick={exportUserData}
                                                className="btn-outline"
                                                style={{ flex: 1, display: 'flex', justifyContent: 'center', gap: '6px', alignItems: 'center', padding: '6px 8px', fontSize: '0.82rem' }}
                                                title="Export visited sites backup JSON file"
                                            >
                                                <Download size={15} /> Export
                                            </button>

                                            <button
                                                onClick={() => fileInputRef.current && fileInputRef.current.click()}
                                                className="btn-outline"
                                                style={{ flex: 1, display: 'flex', justifyContent: 'center', gap: '6px', alignItems: 'center', padding: '6px 8px', fontSize: '0.82rem' }}
                                                title="Import visited sites backup JSON file"
                                            >
                                                <Upload size={15} /> Import
                                            </button>
                                            <input
                                                type="file"
                                                ref={fileInputRef}
                                                onChange={handleFileUpload}
                                                accept=".json"
                                                style={{ display: 'none' }}
                                            />
                                        </div>

                                        {importStatus && (
                                            <div style={{ marginTop: '6px', fontSize: '0.8rem', padding: '4px 8px', borderRadius: '6px', background: 'rgba(255,255,255,0.08)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}>
                                                {importStatus}
                                            </div>
                                        )}
                                    </div>

                                    <div className="settings-section" style={{ marginBottom: '0.3rem', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '0.4rem' }}>
                                        <h3 style={{ marginBottom: '4px' }}>Sites Database</h3>
                                        <button
                                            onClick={() => {
                                                setShowSettings(false);
                                                setShowUpdateSitesModal(true);
                                            }}
                                            className="glass-panel"
                                            style={{
                                                width: '100%',
                                                padding: '6px 8px',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                gap: '8px',
                                                cursor: 'pointer',
                                                fontSize: '0.85rem'
                                            }}
                                        >
                                            <CloudDownload size={16} />
                                            <span>Check for New Sites</span>
                                        </button>
                                    </div>

                                    <div className="settings-section" style={{ marginBottom: '0.3rem', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '0.4rem' }}>
                                        <h3 style={{ marginBottom: '4px' }}>Support us</h3>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                            <a
                                                href="https://www.patreon.com/c/nAPPoTrails"
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="btn-outline patreon-btn"
                                                style={{ width: '100%', display: 'flex', justifyContent: 'center', gap: '8px', alignItems: 'center', padding: '6px 8px' }}
                                            >
                                                <svg className="patreon-icon" viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
                                                    <path d="M0 .48v23.04h4.22V.48H0zm15.385 0c-4.764 0-8.641 3.88-8.641 8.65 0 4.755 3.877 8.636 8.641 8.636 4.75 0 8.615-3.881 8.615-8.636 0-4.77-3.865-8.65-8.615-8.65z" />
                                                </svg>
                                                Patreon
                                            </a>

                                            <a
                                                href={storeUrl}
                                                target="_blank" rel="noopener noreferrer"
                                                className="btn-outline"
                                                style={{
                                                    width: '100%',
                                                    display: 'flex',
                                                    justifyContent: 'center',
                                                    gap: '8px',
                                                    alignItems: 'center',
                                                    textDecoration: 'none',
                                                    color: 'inherit',
                                                    padding: '6px 8px'
                                                }}
                                            >
                                                <Star size={16} />
                                                <span>Rate App</span>
                                            </a>
                                        </div>
                                    </div>

                                    <div className="settings-section" style={{ marginBottom: '0.3rem', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '0.4rem' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                                            <h3 style={{ margin: 0 }}>Theme</h3>
                                            <button
                                                onClick={() => {
                                                    const themeHelp = HELP_ITEMS.find(i => i.id === 'theme');
                                                    if (themeHelp) setSelectedHelpItem(themeHelp);
                                                }}
                                                title="Theme Help"
                                                style={{
                                                    background: 'rgba(255,255,255,0.12)',
                                                    border: '1px solid var(--border-color)',
                                                    borderRadius: '50%',
                                                    width: '20px',
                                                    height: '20px',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    cursor: 'pointer',
                                                    fontSize: '0.75rem',
                                                    fontWeight: 'bold',
                                                    color: 'var(--text-primary)',
                                                    padding: 0,
                                                    lineHeight: 1
                                                }}
                                            >
                                                ?
                                            </button>
                                        </div>
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '6px' }}>
                                            {[
                                                { key: 'dark', label: 'Night Mode', icon: '🌙' },
                                                { key: 'light', label: 'Day Mode', icon: '☀️' }
                                            ].map((t) => (
                                                <button
                                                    key={t.key}
                                                    onClick={() => {
                                                        if (setTheme) setTheme(t.key);
                                                        else if (theme !== t.key) toggleTheme();
                                                    }}
                                                    className={`glass-panel ${theme === t.key ? 'active' : ''}`}
                                                    style={{
                                                        padding: '6px 4px',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        gap: '6px',
                                                        border: theme === t.key ? '1.5px solid var(--accent-primary)' : '1px solid var(--border-color)',
                                                        background: theme === t.key ? 'rgba(88, 166, 255, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                                                        color: 'var(--text-primary)',
                                                        fontWeight: theme === t.key ? 'bold' : 'normal',
                                                        fontSize: '0.82rem',
                                                        cursor: 'pointer',
                                                        borderRadius: '8px',
                                                        transition: 'all 0.2s'
                                                    }}
                                                >
                                                    <span>{t.icon}</span>
                                                    <span>{t.label}</span>
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="settings-section" style={{ marginBottom: '0.3rem', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '0.4rem' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                                            <h3 style={{ margin: 0 }}>Map Style</h3>
                                            <button
                                                onClick={() => {
                                                    const mapStyleHelp = HELP_ITEMS.find(i => i.id === 'mapstyle');
                                                    if (mapStyleHelp) setSelectedHelpItem(mapStyleHelp);
                                                }}
                                                title="Map Style Help"
                                                style={{
                                                    background: 'rgba(255,255,255,0.12)',
                                                    border: '1px solid var(--border-color)',
                                                    borderRadius: '50%',
                                                    width: '20px',
                                                    height: '20px',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    cursor: 'pointer',
                                                    fontSize: '0.75rem',
                                                    fontWeight: 'bold',
                                                    color: 'var(--text-primary)',
                                                    padding: 0,
                                                    lineHeight: 1
                                                }}
                                            >
                                                ?
                                            </button>
                                        </div>
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
                                            {[
                                                { key: 'dark', label: 'Night', icon: '🌙' },
                                                { key: 'light', label: 'Day', icon: '☀️' },
                                                { key: 'satellite', label: 'Satellite', icon: '🛰️' }
                                            ].map((style) => (
                                                <button
                                                    key={style.key}
                                                    onClick={() => setMapStyle(style.key)}
                                                    className={`glass-panel ${mapStyle === style.key ? 'active' : ''}`}
                                                    style={{
                                                        padding: '6px 4px',
                                                        display: 'flex',
                                                        flexDirection: 'column',
                                                        alignItems: 'center',
                                                        gap: '4px',
                                                        border: mapStyle === style.key ? '1px solid var(--accent-primary)' : '1px solid var(--border-color)',
                                                        background: mapStyle === style.key ? 'rgba(88, 166, 255, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                                                        color: 'var(--text-primary)',
                                                        fontSize: '0.78rem',
                                                        cursor: 'pointer',
                                                        borderRadius: '8px',
                                                        transition: 'all 0.2s'
                                                    }}
                                                >
                                                    <span style={{ fontSize: '1.1rem' }}>{style.icon}</span>
                                                    <span>{style.label}</span>
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="settings-section" style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '0.4rem' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                                            <h3 style={{ margin: 0 }}>Map Clustering</h3>
                                            <button
                                                onClick={() => {
                                                    const mapClusterHelp = HELP_ITEMS.find(i => i.id === 'mapcluster');
                                                    if (mapClusterHelp) setSelectedHelpItem(mapClusterHelp);
                                                }}
                                                title="Map Clustering Help"
                                                style={{
                                                    background: 'rgba(255,255,255,0.12)',
                                                    border: '1px solid var(--border-color)',
                                                    borderRadius: '50%',
                                                    width: '20px',
                                                    height: '20px',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    cursor: 'pointer',
                                                    fontSize: '0.75rem',
                                                    fontWeight: 'bold',
                                                    color: 'var(--text-primary)',
                                                    padding: 0,
                                                    lineHeight: 1
                                                }}
                                            >
                                                ?
                                            </button>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '15px', justifyContent: 'space-between' }}>
                                            <p style={{ margin: 0, fontSize: '0.85rem', opacity: 0.9, lineHeight: '1.3', maxWidth: '75%' }}>
                                                Adjust the sensitivity for markers clustering:
                                            </p>
                                            <select
                                                className="glass-panel settings-input"
                                                value={clusterRadius}
                                                onChange={(e) => setClusterRadius(Number(e.target.value))}
                                                style={{
                                                    width: '65px',
                                                    padding: '6px',
                                                    borderRadius: '4px',
                                                    border: '1px solid var(--border-color)',
                                                    color: 'var(--text-primary)',
                                                    background: 'rgba(255,255,255,0.05)',
                                                    textAlign: 'center'
                                                }}
                                            >
                                                {[0, 3, 5, 10, 15, 20, 25, 30, 35].map(radius => (
                                                    <option
                                                        key={radius}
                                                        value={radius}
                                                        style={{ fontWeight: radius === 25 ? 'bold' : 'normal', backgroundColor: 'var(--bg-color)', color: 'var(--text-primary)' }}
                                                    >
                                                        {radius}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>



                                    {/* DEVELOPER MODE TOGGLE */}
                                    {import.meta.env.DEV && (
                                        <div className="settings-section" style={{ marginTop: '1.5rem', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '1rem' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                                <h3 style={{ margin: 0 }}>Developer Mode</h3>
                                                <label className="switch">
                                                    <input type="checkbox" checked={developerMode} onChange={(e) => setDeveloperMode(e.target.checked)} style={{ display: 'none' }} />
                                                    <div style={{ width: 40, height: 20, background: developerMode ? 'var(--accent-primary)' : '#444', borderRadius: 20, position: 'relative', cursor: 'pointer' }}>
                                                        <div style={{ width: 14, height: 14, background: '#000', borderRadius: '50%', position: 'absolute', top: 3, left: developerMode ? 23 : 3, transition: '0.3s' }} />
                                                    </div>
                                                </label>
                                            </div>

                                            {/* DEVICE EMULATION BUTTONS */}
                                            {developerMode && (
                                                <div style={{ marginTop: '15px' }}>
                                                    <p style={{ fontSize: '0.7rem', marginBottom: '8px', opacity: 0.7 }}>EMULATE DEVICE</p>
                                                    <div style={{ display: 'flex', gap: '8px' }}>
                                                        <button onClick={() => handleDeviceToggle('mobile')} style={devBtnStyle(previewDevice === 'mobile')}><Smartphone size={16} /></button>
                                                        <button onClick={() => handleDeviceToggle('tablet')} style={devBtnStyle(previewDevice === 'tablet')}><Tablet size={16} /></button>
                                                        <button onClick={() => handleDeviceToggle('desktop')} style={devBtnStyle(previewDevice === 'desktop')}><Monitor size={16} /></button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </>,
                        getPortalContainer()
                    )}
                </div>
            </div>


            <Suspense fallback={null}>
                {showAuth && <AuthModal onClose={() => { setShowAuth(false); setAuthMessage(null); }} />}
                {showEvents && <EventsModal onClose={() => { setShowEvents(false); if (setHistoryNavState) setHistoryNavState(null); }} />}
                {showNews && <NewsModal onClose={() => setShowNews(false)} />}
                {showFilters && <FiltersModal onClose={() => setShowFilters(false)} />}
                {showShoppingView && <ShoppingView onClose={() => setShowShoppingView(false)} />}
                {showCalendarView && <CalendarView onClose={() => setShowCalendarView(false)} />}
                {showServiceSheetsModal && <ServiceSheetsModal onClose={() => setShowServiceSheetsModal(false)} />}
                {showShare && <ShareModal onClose={() => setShowShare(false)} />}
            </Suspense>
        </header>
    );
};

export default Header;
