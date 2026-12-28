<?php
// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

/**
 * Unit tests for filter_netlab class view and Follow the teacher external services.
 *
 * @package    filter_netlab
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

namespace filter_netlab\external;

use context_course;
use core_external\external_api;

/**
 * Unit tests for save_work, get_my_work, get_class_work and live web services.
 *
 * @package    filter_netlab
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 * @covers     \filter_netlab\external\save_work
 * @covers     \filter_netlab\external\get_my_work
 * @covers     \filter_netlab\external\get_class_work
 * @covers     \filter_netlab\external\live
 */
final class classlive_test extends \advanced_testcase {
    /**
     * A student can save and reload their network, and a teacher can view it in Class view.
     */
    public function test_save_get_and_class_work(): void {
        $this->resetAfterTest();

        $course = $this->getDataGenerator()->create_course();
        $teacher = $this->getDataGenerator()->create_and_enrol($course, 'editingteacher');
        $student = $this->getDataGenerator()->create_and_enrol($course, 'student');
        $idle = $this->getDataGenerator()->create_and_enrol($course, 'student');
        $context = context_course::instance($course->id);
        $workkey = str_repeat('a', 64);
        $state = json_encode(['devices' => [['id' => 'PC1', 'type' => 'pc']], 'links' => []]);

        // Student saves their copy.
        $this->setUser($student);
        $saved = external_api::clean_returnvalue(
            save_work::execute_returns(),
            save_work::execute($context->id, $workkey, $state)
        );
        $this->assertTrue($saved['saved']);

        // Student reloads their own copy.
        $mine = external_api::clean_returnvalue(
            get_my_work::execute_returns(),
            get_my_work::execute($context->id, $workkey)
        );
        $this->assertSame($state, $mine['state']);

        // Teacher retrieves class copies.
        $this->setUser($teacher);
        $class = external_api::clean_returnvalue(
            get_class_work::execute_returns(),
            get_class_work::execute($context->id, $workkey)
        );
        $this->assertCount(1, $class['copies']);
        $this->assertSame((int) $student->id, (int) $class['copies'][0]['userid']);
        $this->assertSame($state, $class['copies'][0]['state']);
        // The student without a copy is listed as not started; the teacher is not.
        $this->assertSame([(int) $idle->id], array_column($class['notstarted'], 'userid'));

        // Student restores original (empty state deletes the copy).
        $this->setUser($student);
        save_work::execute($context->id, $workkey, '');
        $after = external_api::clean_returnvalue(
            get_my_work::execute_returns(),
            get_my_work::execute($context->id, $workkey)
        );
        $this->assertSame('', $after['state']);
    }

    /**
     * A teacher can broadcast a live state and a student can follow it until ended.
     */
    public function test_live_broadcast_and_follow(): void {
        $this->resetAfterTest();

        $course = $this->getDataGenerator()->create_course();
        $teacher = $this->getDataGenerator()->create_and_enrol($course, 'editingteacher');
        $student = $this->getDataGenerator()->create_and_enrol($course, 'student');
        $context = context_course::instance($course->id);
        $workkey = str_repeat('b', 64);
        $state = json_encode(['devices' => [['id' => 'SW1', 'type' => 'switch']], 'links' => []]);

        // Teacher broadcasts.
        $this->setUser($teacher);
        $pub = external_api::clean_returnvalue(
            live::publish_returns(),
            live::publish($context->id, $workkey, $state, '', false)
        );
        $this->assertGreaterThanOrEqual(1, $pub['seq']);

        // Student fetches live broadcast.
        $this->setUser($student);
        $got = external_api::clean_returnvalue(
            live::get_returns(),
            live::get($context->id, $workkey, 0, true)
        );
        $this->assertTrue($got['live']);
        $this->assertSame($state, $got['state']);

        // Teacher ends broadcast.
        $this->setUser($teacher);
        live::publish($context->id, $workkey, '', '', true);

        $this->setUser($student);
        $ended = external_api::clean_returnvalue(
            live::get_returns(),
            live::get($context->id, $workkey, 0, false)
        );
        $this->assertFalse($ended['live']);
    }
}
