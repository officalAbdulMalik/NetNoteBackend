const test = require('node:test');
const assert = require('node:assert/strict');

const User = require('../src/models/User');
const FamilyMember = require('../src/models/FamilyMember');
const Log = require('../src/models/Log');
const profileService = require('../src/services/profile.service');

const originalUserFindById = User.findById;
const originalUserFindByIdAndUpdate = User.findByIdAndUpdate;
const originalFamilyFind = FamilyMember.find;
const originalFamilyFindOne = FamilyMember.findOne;
const originalLogCountDocuments = Log.countDocuments;
const originalLogFindOne = Log.findOne;

const selectQuery = (value) => ({
    select: () => Promise.resolve(value)
});

const populateQuery = (value) => ({
    populate: () => Promise.resolve(value)
});

const sortSelectLeanQuery = (value) => ({
    sort: () => ({
        select: () => ({
            lean: () => Promise.resolve(value)
        })
    })
});

test.afterEach(() => {
    User.findById = originalUserFindById;
    User.findByIdAndUpdate = originalUserFindByIdAndUpdate;
    FamilyMember.find = originalFamilyFind;
    FamilyMember.findOne = originalFamilyFindOne;
    Log.countDocuments = originalLogCountDocuments;
    Log.findOne = originalLogFindOne;
});

test('getProfileSummary returns screen-ready profile data', async () => {
    const now = Date.now();
    const user = {
        _id: 'user-1',
        fullName: 'Sarah Jenkins',
        email: 'sarah.jenkins@email.com',
        avatarUrl: null,
        isPremium: true,
        activeChildId: 'child-2'
    };
    const sofia = {
        _id: 'child-1',
        name: 'Sofia',
        dateOfBirth: new Date(now - 240 * 24 * 60 * 60 * 1000),
        photoUrl: null,
        gender: 'Girl'
    };
    const adam = {
        _id: 'child-2',
        name: 'Adam',
        dateOfBirth: new Date(now - 120 * 24 * 60 * 60 * 1000),
        photoUrl: null,
        gender: 'Boy'
    };

    User.findById = () => selectQuery(user);
    FamilyMember.find = (filter) => {
        if (filter.userId === 'user-1') {
            return populateQuery([
                { childId: sofia, role: 'admin' },
                { childId: adam, role: 'viewer' }
            ]);
        }

        assert.deepEqual(filter.childId, { $in: ['child-1', 'child-2'] });
        assert.equal(filter.userId.$ne, 'user-1');
        return selectQuery([
            { userId: 'caregiver-1' },
            { userId: 'caregiver-2' },
            { userId: 'caregiver-1' }
        ]);
    };
    Log.countDocuments = (filter) => {
        assert.deepEqual(filter.childId, { $in: ['child-1', 'child-2'] });
        return Promise.resolve(142);
    };
    Log.findOne = (filter) => {
        const loggedAt = filter.childId === 'child-1'
            ? new Date(now - 2 * 60 * 60 * 1000)
            : new Date(now - 30 * 60 * 1000);
        return sortSelectLeanQuery({ loggedAt });
    };

    const summary = await profileService.getProfileSummary('user-1');

    assert.equal(summary.user.fullName, 'Sarah Jenkins');
    assert.equal(summary.user.membershipLabel, 'Premium Member');
    assert.deepEqual(summary.stats, {
        children: 2,
        caregivers: 2,
        logs: 142
    });
    assert.equal(summary.activeBaby.id, 'child-2');
    assert.equal(summary.babies.length, 2);
    assert.equal(summary.babies[0].initial, 'S');
    assert.equal(summary.babies[0].lastLoggedLabel, '2h ago');
});

test('getProfileSummary handles accounts with no children', async () => {
    User.findById = () => selectQuery({
        _id: 'user-1',
        fullName: 'Sarah Jenkins',
        email: 'sarah.jenkins@email.com',
        isPremium: false
    });
    FamilyMember.find = () => populateQuery([]);

    const summary = await profileService.getProfileSummary('user-1');

    assert.equal(summary.stats.children, 0);
    assert.equal(summary.stats.caregivers, 0);
    assert.equal(summary.stats.logs, 0);
    assert.equal(summary.activeBaby, null);
    assert.deepEqual(summary.babies, []);
    assert.equal(summary.user.membershipLabel, 'Free Member');
});

test('setActiveChild stores only accessible children', async () => {
    FamilyMember.findOne = (filter) => {
        assert.deepEqual(filter, {
            userId: 'user-1',
            childId: 'child-1',
            isActive: true
        });
        return Promise.resolve({ _id: 'member-1' });
    };
    User.findByIdAndUpdate = (userId, update, options) => {
        assert.equal(userId, 'user-1');
        assert.equal(update.activeChildId, 'child-1');
        assert.equal(options.new, true);
        return selectQuery({ _id: userId, activeChildId: 'child-1' });
    };

    const user = await profileService.setActiveChild('user-1', 'child-1');

    assert.equal(user.activeChildId, 'child-1');
});

test('setActiveChild rejects inaccessible children', async () => {
    FamilyMember.findOne = () => Promise.resolve(null);

    await assert.rejects(
        () => profileService.setActiveChild('user-1', 'child-9'),
        {
            message: 'Child not found or access denied',
            status: 404,
            code: 'CHILD_NOT_FOUND'
        }
    );
});
